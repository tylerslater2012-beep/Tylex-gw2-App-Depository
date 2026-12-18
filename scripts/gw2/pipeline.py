#!/usr/bin/env python3
"""Tylex GW2 Depository data refresh. Standard library only. See scripts/gw2/README.md."""
import base64, datetime, html, html.parser, json, os, re, struct, sys, time, urllib.parse, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATA = os.path.join(ROOT, "data", "gw2")
UA = "TylexGW2Depository/1.0 (+https://tylexgw2depository.com)"
API = "https://api.guildwars2.com/v2"
WIKI = "https://wiki.guildwars2.com/api.php"
ALLOWED = ("https://api.guildwars2.com/", "https://wiki.guildwars2.com/", "https://metabattle.com/")
PROF = {1: "Guardian", 2: "Warrior", 3: "Engineer", 4: "Ranger", 5: "Thief", 6: "Elementalist", 7: "Mesmer", 8: "Necromancer", 9: "Revenant"}
WEAPON = {5: "Axe", 35: "Longbow", 47: "Dagger", 49: "Focus", 50: "Greatsword", 51: "Hammer", 53: "Mace", 54: "Pistol", 85: "Rifle", 86: "Scepter", 87: "Shield", 89: "Staff", 90: "Sword", 102: "Torch", 103: "Warhorn", 107: "Shortbow", 265: "Spear"}
LEGEND = {1: "Dragon", 2: "Assassin", 3: "Dwarf", 4: "Demon", 5: "Renegade", 6: "Centaur", 7: "Alliance", 8: "Entity"}


def http(url, retries=3, timeout=20):
    if not url.startswith(ALLOWED):
        raise ValueError("blocked url: " + url)
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read().decode("utf-8", "replace"), r.headers
        except Exception:
            if i == retries - 1:
                raise
            time.sleep(2 ** i)


def api_json(path, **q):
    body, h = http(API + path + ("?" + urllib.parse.urlencode(q) if q else ""))
    return json.loads(body), h


def api_pages(path):
    out, page, total = [], 0, 1
    while page < total:
        d, h = api_json(path, page=page, page_size=200)
        out += d
        total = int(h.get("X-Page-Total", 1))
        page += 1
    return out


def decode(code):
    """Decode a build template chat link (format per the GW2 wiki 'Chat link format')."""
    b = base64.b64decode(code.strip()[2:-1])
    if len(b) < 44 or b[0] != 0x0D or b[1] not in PROF:
        raise ValueError("not a build template link")
    pal = struct.unpack("<10H", b[8:28])
    d = {"profId": b[1], "profession": PROF[b[1]],
         "specs": [(b[2 + 2 * i], [(b[3 + 2 * i] >> s) & 3 for s in (0, 2, 4)]) for i in range(3)],
         "palette": {"heal": pal[0], "util1": pal[2], "util2": pal[4], "util3": pal[6], "elite": pal[8]},
         "legends": [LEGEND.get(x) for x in b[28:32]] if b[1] == 9 else None, "weapons": [], "overrides": []}
    rest = b[44:]
    if rest:
        n = rest[0]
        if len(rest) >= 1 + 2 * n:
            d["weapons"] = [WEAPON.get(x, str(x)) for x in struct.unpack("<%dH" % n, rest[1:1 + 2 * n])]
            r2 = rest[1 + 2 * n:]
            if r2 and len(r2) >= 1 + 4 * r2[0]:
                d["overrides"] = list(struct.unpack("<%dI" % r2[0], r2[1:1 + 4 * r2[0]]))
    return d


def load_reference():
    profs = api_json("/professions", ids="all", v="latest")[0]
    return {"specs": {s["id"]: s for s in api_pages("/specializations")},
            "traits": {t["id"]: t["name"] for t in api_pages("/traits")},
            "pal": {p["id"]: {a: b for a, b in p.get("skills_by_palette", [])} for p in profs}}


def skill_names(ids):
    ids, out = sorted({i for i in ids if i}), {}
    for k in range(0, len(ids), 150):
        for s in api_json("/skills", ids=",".join(map(str, ids[k:k + 150])))[0]:
            out[s["id"]] = s["name"]
    return out


def skill_ids(d, ref):
    pal = ref["pal"].get(d["profession"], {})
    return {slot: pal.get(pid) for slot, pid in d["palette"].items()}


def resolve(d, ref, names):
    specs = []
    for sid, pos in d["specs"]:
        s = ref["specs"].get(sid)
        if not s:
            specs.append({"id": sid, "name": None, "traits": []})
            continue
        mt, picks = s.get("major_traits", []), []
        for tier, p in enumerate(pos):
            if p and len(mt) > tier * 3 + p - 1:
                picks.append(ref["traits"].get(mt[tier * 3 + p - 1]))
        specs.append({"id": sid, "name": s["name"], "elite": s.get("elite", False), "traits": picks})
    ids = skill_ids(d, ref)
    return {"profession": d["profession"], "specializations": specs, "legends": d["legends"],
            "skills": {k: names.get(v) for k, v in ids.items()}, "codeWeapons": d["weapons"],
            "unresolved": sum(1 for v in ids.values() if v is None or v not in names)}


MODE = re.compile(r"\bin ((?:pve|wvw|pvp)(?:(?:,\s*and\s+|,\s*|\s+and\s+)(?:pve|wvw|pvp))*)(?:\s+only)?", re.I)


def modes(text):
    found = set()
    for m in MODE.finditer(text):
        found |= set(re.findall(r"pve|wvw|pvp", m.group(1).lower()))
    return sorted(found) or ["all"]


class Notes(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.h, self.items, self.hl, self.htxt = {}, [], 0, []
        self.skip, self.li, self.buf = 0, 0, []

    def handle_starttag(self, tag, a):
        if re.fullmatch(r"h[2-5]", tag):
            self.hl, self.htxt = int(tag[1]), []
        elif tag in ("s", "del", "strike"):
            self.skip += 1
        elif tag == "li":
            self.li += 1
            self.buf = [] if self.li == 1 else self.buf

    def handle_endtag(self, tag):
        if re.fullmatch(r"h[2-5]", tag) and self.hl:
            self.h[self.hl] = re.sub(r"\[edit\]|\s+", " ", "".join(self.htxt)).strip()
            for k in [k for k in self.h if k > self.hl]:
                del self.h[k]
            self.hl = 0
        elif tag in ("s", "del", "strike"):
            self.skip = max(0, self.skip - 1)
        elif tag == "li" and self.li:
            self.li -= 1
            if self.li == 0:
                t = re.sub(r"\s+", " ", "".join(self.buf)).strip()
                if t and "Profession Skills" in self.h.get(3, ""):
                    self.items.append({"section": self.h.get(2, ""), "profession": self.h.get(4), "spec": self.h.get(5), "text": t})
                self.buf = []

    def handle_data(self, data):
        if self.hl:
            self.htxt.append(data)
        elif self.li and not self.skip:
            self.buf.append(data)


def parse_date(text):
    m = re.search(r"([A-Z][a-z]+) (\d{1,2}), (\d{4})", text or "")
    if not m:
        return None
    try:
        return datetime.datetime.strptime(m.group(0), "%B %d, %Y").date().isoformat()
    except ValueError:
        return None


def patch_ledger(cfg, state, force):
    q = urllib.parse.urlencode({"action": "query", "list": "allpages", "apprefix": "Game updates/", "apfrom": "Game updates/" + cfg["since"], "aplimit": 500, "format": "json", "formatversion": 2})
    titles = json.loads(http(WIKI + "?" + q)[0])["query"]["allpages"]
    today = datetime.date.today()
    done, records = state.setdefault("pages", {}), []
    old = {}
    p = os.path.join(DATA, "patch-ledger.json")
    if os.path.exists(p):
        for r in json.load(open(p))["records"]:
            old.setdefault(r["page"], []).append(r)
    for t in titles:
        m = re.fullmatch(r"Game updates/(\d{4}-\d{2}-\d{2})", t["title"])
        if not m or m.group(1) < cfg["since"]:
            continue
        page_date = m.group(1)
        recent = (today - datetime.date.fromisoformat(page_date)).days <= 45
        if t["title"] in done and not recent and not force and t["title"] in old:
            records += old[t["title"]]
            continue
        time.sleep(0.5)
        try:
            body = http(WIKI + "?" + urllib.parse.urlencode({"action": "parse", "page": t["title"], "prop": "text", "format": "json", "formatversion": 2}))[0]
            text = json.loads(body)["parse"]["text"]
        except (OSError, KeyError, ValueError) as e:
            print("warning: skipping %s (%s); keeping previous records" % (t["title"], e), file=sys.stderr)
            records += old.get(t["title"], [])
            continue
        parser = Notes()
        parser.feed(text)
        for it in parser.items:
            name = it["text"].split(":", 1)[0].strip() if ":" in it["text"][:90] else None
            records.append({"page": t["title"], "date": parse_date(it["section"]) or page_date, "profession": it["profession"], "spec": it["spec"],
                            "name": name, "text": it["text"], "modes": modes(it["text"]),
                            "sourceUrl": "https://wiki.guildwars2.com/wiki/" + urllib.parse.quote(t["title"].replace(" ", "_"), safe="/")})
        done[t["title"]] = int(time.time())
    return records


def metabattle(cfg, state):
    seen, out, live = state.setdefault("builds", {}), [], set()
    for cat in cfg["metabattleCategories"]:
        body, _ = http(cat["url"])
        links = sorted(set(re.findall(r'href="(/wiki/Build:[^"#?]+)"', body)))
        live.update("https://metabattle.com" + l for l in links)
        links.sort(key=lambda l: seen.get(l, 0))
        for l in links[:cfg["maxBuildsPerRun"]]:
            time.sleep(1.0)
            try:
                text = html.unescape(re.sub(r"<[^>]+>", " ", http("https://metabattle.com" + l)[0]))
            except Exception as e:
                out.append({"url": "https://metabattle.com" + l, "error": str(e)[:80]})
                continue
            code = re.search(r"\[&DQ[A-Za-z0-9+/=]{20,}\]", text)
            upd = re.search(r"last updated on\s+([A-Z][a-z]+ \d{1,2}, \d{4})", text)
            pat = re.search(r"up to date for the\s+([A-Z][a-z]+ \d{1,2}, \d{4})\s+patch", text)
            title = re.search(r"#\s*(.+?)\s{2,}", text)
            out.append({"source": "MetaBattle (CC BY-SA)", "url": "https://metabattle.com" + l, "name": urllib.parse.unquote(l.split("Build:", 1)[1]).replace("_", " "),
                        "styles": cat["styles"], "templateCode": code.group(0) if code else None,
                        "lastUpdated": parse_date(upd.group(1)) if upd else None, "upToDateForPatch": parse_date(pat.group(1)) if pat else None})
            seen[l] = int(time.time())
    state["liveBuilds"] = sorted(live)
    return out


UNCHANGED = re.compile(r"\bunchanged\.?\s*$", re.I)
FIX_ONLY = re.compile(r"^[^:]*:\s*Fixed an issue[^.]*\.\s*$")


def audit(builds, ledger):
    real = [r for r in ledger if r["date"] and not UNCHANGED.search(r["text"])]
    latest = max([r["date"] for r in ledger if r["date"]] or ["0000"])
    balance = max([r["date"] for r in real if set(r["modes"]) & {"wvw", "all"} and not FIX_ONLY.match(r["text"])] or ["0000"])
    res = []
    for b in builds:
        r = b.get("resolved")
        if not r:
            continue
        names = {s["name"] for s in r["specializations"] if s.get("name")} | {t for s in r["specializations"] for t in s["traits"] if t} | {v for v in r["skills"].values() if v}
        names = {n.lower() for n in names}
        known = [d for d in (b.get("lastUpdated"), b.get("upToDateForPatch")) if d]
        since = max(known) if known else None
        hits = [] if since is None else [e for e in real if e["name"] and e["name"].lower() in names and e["date"] > since
                and set(e["modes"]) & {"wvw", "all"} and e["profession"] in (r["profession"], "General", None)]
        nonfix = [h for h in hits if not FIX_ONLY.match(h["text"])]
        behind = bool(nonfix) or bool(b.get("upToDateForPatch") and b["upToDateForPatch"] < balance)
        res.append({"name": b["name"], "url": b["url"], "lastUpdated": b.get("lastUpdated"), "upToDateForPatch": b.get("upToDateForPatch"),
                    "baselineKnown": since is not None,
                    "behindLatestPatch": behind,
                    "changesSinceLastUpdate": [{"date": h["date"], "name": h["name"], "text": h["text"], "modes": h["modes"], "sourceUrl": h["sourceUrl"]} for h in hits]})
    return res, latest, balance


def ai_notes(entry):
    url, key, model = os.environ.get("AI_API_URL", ""), os.environ.get("AI_API_KEY", ""), os.environ.get("AI_MODEL", "")
    if not (url.startswith("https://") and key and model and entry["changesSinceLastUpdate"]):
        return None
    prompt = ("Guild Wars 2 WvW build '%s'. Official patch changes since the build page was last updated:\n%s\nExplain briefly how each change affects this build. "
              "Mention only skills or traits that appear above. No invented numbers." % (entry["name"], "\n".join("- %s: %s" % (c["date"], c["text"]) for c in entry["changesSinceLastUpdate"][:20])))
    req = urllib.request.Request(url, data=json.dumps({"model": model, "messages": [{"role": "user", "content": prompt}], "temperature": 0}).encode(),
                                 headers={"Content-Type": "application/json", "Authorization": "Bearer " + key, "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read())["choices"][0]["message"]["content"][:1500]
    except Exception:
        return None


def write(name, obj):
    with open(os.path.join(DATA, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)


def main():
    force = "--force" in sys.argv
    os.makedirs(DATA, exist_ok=True)
    cfg = json.load(open(os.path.join(DATA, "config.json")))
    sp = os.path.join(DATA, "state.json")
    state = json.load(open(sp)) if os.path.exists(sp) else {}
    build_id = api_json("/build")[0]["id"]
    ledger = patch_ledger(cfg, state, force or state.get("gameBuild") != build_id)
    lp = os.path.join(DATA, "patch-ledger.json")
    if os.path.exists(lp) and len(ledger) < 0.7 * len(json.load(open(lp))["records"]):
        sys.exit("ledger shrank by more than 30 percent; aborting without writing")
    builds = metabattle(cfg, state)
    ref = load_reference()
    for b in builds:
        if b.get("templateCode"):
            try:
                b["decoded"] = decode(b["templateCode"])
            except Exception as e:
                b["decodeError"] = str(e)[:80]
    names = skill_names([i for b in builds if b.get("decoded") for i in skill_ids(b["decoded"], ref).values()])
    for b in builds:
        if b.get("decoded"):
            b["resolved"] = resolve(b["decoded"], ref, names)
            b.pop("decoded", None)
    bp, ap = os.path.join(DATA, "builds.json"), os.path.join(DATA, "audit.json")
    prev = {}
    if os.path.exists(bp):
        prev = {b["url"]: b for b in json.load(open(bp)).get("builds", []) if b.get("url")}
    fresh = {b["url"] for b in builds if b.get("url") and not b.get("error")}
    merged = dict(prev)
    for b in builds:
        if b.get("url") and not (b.get("error") and b["url"] in prev):
            merged[b["url"]] = b
    live = set(state.get("liveBuilds", []))
    if live:
        merged = {u: b for u, b in merged.items() if u in live}
    builds = sorted(merged.values(), key=lambda b: b.get("name") or b.get("url", ""))
    old_ai = {}
    if os.path.exists(ap):
        old_ai = {a["url"]: a for a in json.load(open(ap)).get("audits", []) if a.get("url")}
    report, latest, balance = audit(builds, ledger)
    ai_left = cfg["maxAiBuildsPerRun"]
    for e in report:
        o = old_ai.get(e["url"], {})
        same = o.get("changesSinceLastUpdate") == e["changesSinceLastUpdate"]
        e["aiNotes"] = o.get("aiNotes") if same else None
        e["aiNotesStatus"] = o.get("aiNotesStatus") if same and e["aiNotes"] else None
        if e["url"] in fresh and ai_left > 0 and e["changesSinceLastUpdate"]:
            ai_left -= 1
            notes = ai_notes(e)
            if notes:
                e["aiNotes"], e["aiNotesStatus"] = notes, "AI-generated, unverified"
    stamp = datetime.datetime.utcnow().isoformat() + "Z"
    write("patch-ledger.json", {"generated": stamp, "gameBuild": build_id, "latestPatchDate": latest, "records": ledger})
    write("builds.json", {"generated": stamp, "gameBuild": build_id, "builds": builds})
    write("audit.json", {"generated": stamp, "gameBuild": build_id, "latestPatchDate": latest, "latestBalancePatchDate": balance, "audits": report})
    state["gameBuild"] = build_id
    write("state.json", state)
    print("ok build=%s ledger=%d builds=%d audits=%d fresh=%d" % (build_id, len(ledger), len(builds), len(report), len(fresh)))


if __name__ == "__main__":
    main()
