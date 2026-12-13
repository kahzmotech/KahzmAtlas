#!/usr/bin/env python3
"""Harvest candidate entries for a region from Wikidata into the staging folder.

Machines draft, humans review: this script ONLY writes to pipeline/staging/. Nothing it
produces is published. An editor turns a candidate into an entry by hand, checks every
source, and sets the grades.

Usage:
    python3 pipeline/harvest/wikidata_region.py --region IN-DL --bbox 76.83,28.40,77.35,28.89 --contact https://your-site/contact

Needs only the Python standard library (3.10+). Wikidata data is CC0.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

ENDPOINT = "https://query.wikidata.org/sparql"
ROOT = Path(__file__).resolve().parents[2]

# Items located in the region (P131*, transitively) whose class is folklore-relevant.
# Every QID below was checked against Wikidata on 2026-12-13 (label shown). Extend as editors
# find useful classes; keep the list conservative, because every hit costs review time.
CLASSES = {
    "Q2239243": "mythical creature",
    "Q189349": "urban legend",
    "Q5832296": "haunted place",
    "Q697295": "shrine",
    "Q2639699": "dargah",
    "Q1473950": "stepwell",
    "Q1370598": "structure of worship",
    "Q839954": "archaeological site",
    "Q1081138": "historic site",
    "Q57821": "fortification",
}

# Items with coordinates inside the region's bounding box, whose class (or a superclass) is
# in CLASSES. wikibase:box uses the service's geo index, so this stays fast; walking P131*
# over a whole state times out on the public endpoint.
QUERY = """
SELECT ?item ?itemLabel ?itemDescription ?root ?coord ?enwiki WHERE {{
  SERVICE wikibase:box {{
    ?item wdt:P625 ?coord .
    bd:serviceParam wikibase:cornerSouthWest "Point({west} {south})"^^geo:wktLiteral .
    bd:serviceParam wikibase:cornerNorthEast "Point({east} {north})"^^geo:wktLiteral .
  }}
  VALUES ?root {{ {classes} }}
  ?item wdt:P31 ?class .
  ?class wdt:P279* ?root .
  OPTIONAL {{ ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> . }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,hi,ur". }}
}}
LIMIT 3000
"""


def sparql(query: str, contact: str) -> dict:
    # Identify the bot with a contact URL, as Wikimedia's User-Agent policy asks.
    ua = f"KahzmAtlasHarvester/0.1 ({contact}) python-urllib"
    url = ENDPOINT + "?" + urllib.parse.urlencode({"query": query, "format": "json"})
    req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "application/sparql-results+json"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < 3:
                wait = int(e.headers.get("Retry-After", "30"))
                print(f"rate limited, waiting {wait}s", file=sys.stderr)
                time.sleep(wait)
                continue
            raise
    raise RuntimeError("unreachable")


def parse_point(wkt: str | None) -> tuple[float, float] | None:
    # "Point(77.2426934 28.634963)"
    if not wkt or not wkt.startswith("Point("):
        return None
    lon, lat = wkt[6:-1].split()
    return float(lat), float(lon)


def existing_qids() -> set[str]:
    """QIDs already used by entries, so reviewers only see new candidates."""
    found = set()
    for f in (ROOT / "data" / "entries").rglob("*.md"):
        for line in f.read_text(encoding="utf-8").splitlines():
            if line.startswith("wikidata:"):
                found.add(line.split(":", 1)[1].strip())
    return found


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--region", required=True, help="ISO 3166-2 code, e.g. IN-DL")
    ap.add_argument("--bbox", required=True, help="west,south,east,north as in data/regions/<code>.yaml")
    ap.add_argument("--contact", required=True, help="URL or mailbox for the bot's User-Agent")
    args = ap.parse_args()

    classes = " ".join(f"wd:{c}" for c in CLASSES)
    west, south, east, north = (float(x) for x in args.bbox.split(","))
    data = sparql(QUERY.format(classes=classes, west=west, south=south, east=east, north=north), args.contact)
    known = existing_qids()

    candidates: dict[str, dict] = {}
    for b in data["results"]["bindings"]:
        qid = b["item"]["value"].rsplit("/", 1)[1]
        if qid in known:
            continue
        c = candidates.setdefault(qid, {
            "wikidata": qid,
            "label": b.get("itemLabel", {}).get("value"),
            "description": b.get("itemDescription", {}).get("value"),
            "classes": set(),
            "coord": parse_point(b.get("coord", {}).get("value")),
            "enwiki": b.get("enwiki", {}).get("value"),
        })
        c["classes"].add(CLASSES.get(b["root"]["value"].rsplit("/", 1)[1], "?"))

    out_dir = ROOT / "pipeline" / "staging" / args.region
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"wikidata-{date.today().isoformat()}.json"
    rows = sorted(({**c, "classes": sorted(c["classes"])} for c in candidates.values()), key=lambda c: c["label"] or "")
    out.write_text(json.dumps({
        "region": args.region,
        "source": "Wikidata SPARQL (CC0)",
        "harvested": date.today().isoformat(),
        "status": "UNREVIEWED: candidates only, not entries",
        "candidates": rows,
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(rows)} new candidates -> {out.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
