#!/usr/bin/env python3
"""One-off, read-only probe of possible Gem Store sale-data sources.

Prints status, size and field names only, plus a few truncated sample rows.
Writes no files and changes nothing. Always exits 0 so every source is tried.
"""
import json
import urllib.request

SOURCES = [
    ("Official API catalog", "https://api.guildwars2.com/v2/gemstore/catalog?ids=all"),
    ("Official API catalog (ids)", "https://api.guildwars2.com/v2/gemstore/catalog"),
    ("datawars2 catalogue", "https://api.datawars2.ie/gw2/v1/gemstore/catalogue/json"),
    ("datawars2 index", "https://api.datawars2.ie/gw2/v1/gemstore/index/json"),
    ("datawars2 categories", "https://api.datawars2.ie/gw2/v1/gemstore/categories/json"),
]
UA = "TylexGW2Depository-Probe/1.0 (https://tylexgw2depository.com)"
KEYWORDS = ("discount", "sale", "price", "cost", "percent", "original", "regular")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.status, resp.headers.get("Content-Type", ""), resp.read(3_000_000)


def keys_of(obj, depth=0, prefix=""):
    out = []
    if isinstance(obj, dict) and depth < 3:
        for k, v in obj.items():
            out.append(prefix + str(k))
            out.extend(keys_of(v, depth + 1, prefix + str(k) + "."))
    elif isinstance(obj, list) and obj and depth < 3:
        out.extend(keys_of(obj[0], depth + 1, prefix + "[]."))
    return out


def main():
    for name, url in SOURCES:
        print("=== %s ===\n%s" % (name, url))
        try:
            status, ctype, body = fetch(url)
        except Exception as exc:  # noqa: BLE001
            print("FAILED: %s: %s\n" % (type(exc).__name__, str(exc)[:200]))
            continue
        print("status=%s content-type=%s bytes=%d" % (status, ctype, len(body)))
        try:
            data = json.loads(body.decode("utf-8", "replace"))
        except Exception:  # noqa: BLE001
            print("not JSON; first 200 chars: %r\n" % body[:200].decode("utf-8", "replace"))
            continue
        kind = type(data).__name__
        size = len(data) if hasattr(data, "__len__") else "-"
        print("json=%s length=%s" % (kind, size))
        keys = keys_of(data)
        print("fields (up to 60): %s" % ", ".join(keys[:60]))
        hits = sorted({k for k in keys if any(w in k.lower() for w in KEYWORDS)})
        print("price/sale-related fields: %s" % (", ".join(hits) or "none"))
        sample = data[:3] if isinstance(data, list) else (list(data.items())[:3] if isinstance(data, dict) else data)
        print("sample: %s\n" % json.dumps(sample, ensure_ascii=False)[:900])


if __name__ == "__main__":
    main()
