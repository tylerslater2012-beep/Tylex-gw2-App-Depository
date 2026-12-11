#!/usr/bin/env python3
"""Black Lion / Gem Store sales refresh.

Reads CONFIRMED sale data from the GW2 Wiki (Semantic MediaWiki) and writes
data/black-lion-sales.json. A row is only written when the wiki lists both a
regular gem cost and a lower discounted gem cost. Nothing is estimated or
calculated from announcements. If any fetch fails the script exits non-zero
and leaves the previous data file untouched.
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

WIKI_API = "https://wiki.guildwars2.com/api.php"
OUT_PATH = os.path.join("data", "black-lion-sales.json")
USER_AGENT = "TylexGW2Depository-SalesRefresh/1.0 (https://tylexgw2depository.com)"
PAGE_LIMIT = 250
MAX_PAGES = 8
TIMEOUT = 25
RETRIES = 3

PRINTOUTS = "|?Has gem cost|?Has discounted gem cost|?Has notes|?Has canonical name|?Has game id"
QUERIES = [
    ("GW2 Wiki (Gem Store)", "[[Has vendor::Gem Store]][[Has availability::Current]][[Has discounted gem cost::+]]"),
    ("GW2 Wiki (Black Lion)", "[[Has vendor::Black Lion Trading Company||Black Lion Chest||Black Lion Statuette Vendor]][[Has availability::Current]][[Has discounted gem cost::+]]"),
]
MONTHS = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec"
DATE_RE = re.compile(r"\b(" + MONTHS + r")[a-z]*\s+(\d{1,2}),\s*(20\d{2})\b", re.I)


def http_json(url):
    last = None
    for attempt in range(RETRIES):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(2 * (attempt + 1))
    raise RuntimeError("fetch failed: %s" % last)


def first(values):
    return values[0] if isinstance(values, list) and values else None


def to_int(value):
    if isinstance(value, dict):
        value = value.get("raw", value.get("fulltext"))
    try:
        n = float(str(value).replace(",", ""))
    except (TypeError, ValueError):
        return 0
    return int(round(n)) if n == n and n > 0 else 0


def note_text(values):
    parts = []
    for v in values or []:
        parts.append(str(v.get("fulltext") or v.get("raw") or "") if isinstance(v, dict) else str(v or ""))
    return re.sub(r"\s+", " ", " \u2022 ".join(p for p in parts if p)).strip()[:300]


def explicit_dates(text):
    """Dates are only read when the note states a full year; nothing is guessed."""
    found = []
    for m in DATE_RE.finditer(text):
        try:
            d = datetime.strptime("%s %s %s" % (m.group(1)[:3].title(), m.group(2), m.group(3)), "%b %d %Y")
        except ValueError:
            continue
        found.append(d.replace(tzinfo=timezone.utc))
    start = found[0].isoformat().replace("+00:00", "Z") if len(found) >= 1 else ""
    end = ""
    if len(found) >= 2:
        end = found[1].replace(hour=23, minute=59, second=59).isoformat().replace("+00:00", "Z")
    return start, end


def parse_results(payload, source):
    rows = []
    results = ((payload or {}).get("query") or {}).get("results") or {}
    if isinstance(results, list):
        results = {str(i): r for i, r in enumerate(results)}
    for key, entry in results.items():
        po = (entry or {}).get("printouts") or {}
        regular = to_int(first(po.get("Has gem cost")))
        sale = to_int(first(po.get("Has discounted gem cost")))
        if sale <= 0 or regular <= 0 or sale >= regular:
            continue
        name = first(po.get("Has canonical name"))
        name = str(name).strip() if name else str((entry or {}).get("fulltext") or key).split("#")[0].strip()
        if not name:
            continue
        item_id = to_int(first(po.get("Has game id")))
        notes = note_text(po.get("Has notes"))
        start, end = explicit_dates(notes)
        url = str((entry or {}).get("fullurl") or "")
        if not url.startswith("https://wiki.guildwars2.com/"):
            url = ""
        rows.append({
            "name": name[:120],
            "itemId": item_id,
            "saleGems": sale,
            "regularGems": regular,
            "percentOff": int(round((regular - sale) * 100.0 / regular)),
            "startIso": start,
            "endIso": end,
            "notes": notes,
            "source": source,
            "wikiUrl": url,
        })
    return rows


def fetch_query(source, condition):
    rows = []
    offset = 0
    for _ in range(MAX_PAGES):
        q = condition + PRINTOUTS + "|limit=%d|offset=%d" % (PAGE_LIMIT, offset)
        url = WIKI_API + "?" + urllib.parse.urlencode({"action": "ask", "query": q, "format": "json"})
        payload = http_json(url)
        if "error" in payload:
            raise RuntimeError("wiki error: %s" % json.dumps(payload["error"])[:200])
        rows.extend(parse_results(payload, source))
        cont = payload.get("query-continue-offset")
        if not cont:
            break
        offset = int(cont)
    return rows


def validate(doc):
    assert doc["schemaVersion"] == 1
    assert isinstance(doc["rows"], list)
    for r in doc["rows"]:
        assert r["regularGems"] > r["saleGems"] > 0
        assert 0 < r["percentOff"] < 100
        assert r["name"]


def main():
    merged = {}
    for source, cond in QUERIES:
        for row in fetch_query(source, cond):
            merged.setdefault((row["name"].lower(), row["saleGems"], row["regularGems"]), row)
    rows = sorted(merged.values(), key=lambda r: (-r["percentOff"], r["name"].lower()))
    doc = {
        "schemaVersion": 1,
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sources": [s for s, _ in QUERIES],
        "note": "Confirmed wiki sale rows only (regular and discounted gem cost both listed). No estimated prices.",
        "count": len(rows),
        "rows": rows,
    }
    validate(doc)
    old = None
    if os.path.exists(OUT_PATH):
        try:
            with open(OUT_PATH, encoding="utf-8") as fh:
                old = json.load(fh)
        except Exception:  # noqa: BLE001
            old = None
    if old and old.get("rows") == doc["rows"]:
        print("No sale changes (%d rows)." % len(rows))
        return 0
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    tmp = OUT_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(doc, fh, indent=2, ensure_ascii=False)
        fh.write("\n")
    os.replace(tmp, OUT_PATH)
    print("Wrote %d confirmed sale rows." % len(rows))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001
        print("Refresh failed, previous data kept: %s" % exc, file=sys.stderr)
        sys.exit(1)
