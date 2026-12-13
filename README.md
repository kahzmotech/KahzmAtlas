# KahzmAtlas

A free, open-source research encyclopedia of folklore, urban legends, supernatural beings, paranormal claims and secret-organization lore. You open it on a world map, click a region, and get every documented belief tied to that place. Each entry reads like a declassified case file, and every claim cites its source and carries an evidence grade.

**Current state:** Phase 1, Delhi (IN-DL). 11 seed entries, 48 graded claims and 22 checked sources, all still `draft` and awaiting editor review.

## Run it

Needs Node 22+ (developed on Node 26 LTS).

```bash
npm install
npm run basemap   # once: downloads the Delhi basemap (~36 MB, needs the pmtiles CLI)
npm run dev       # compiles data/ and starts http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run data` | Validate `data/` and compile JSON, GeoJSON, CSV and the read-only API |
| `npm run data:check` | Validate only, and list every open `VERIFY` note |
| `npm run check` | Data plus TypeScript and Svelte checks |
| `npm run build` | Static site in `build/`, ready for any static host |
| `npm run preview` | Serve `build/` locally |

## Layout

```
data/                    source of truth: reviewed by pull request
  schema/                JSON Schemas for entries, sources, regions
  entries/<types>/*.md   one file per entry: YAML front matter + Markdown narrative
  sources/*.yaml         one file per source, with how it was verified
  regions/*.yaml         region metadata (boundary, basemap, intro)
  geo/                   region boundaries (Natural Earth, public domain)
  traditions.yaml        religions, cultures, folk streams
scripts/build-data.mjs   validator + compiler (fails on bad grades, missing sources, broken links)
src/                     SvelteKit site (static adapter): map, region panel, dossier pages
static/basemap/          Protomaps PMTiles extract + Noto fonts + sprites (self-hosted, no API keys)
pipeline/harvest/        polite harvesters (Wikidata) that write to pipeline/staging/ only
.github/workflows/       validation on every PR; deploy to GitHub Pages
```

The site is static: every page is prerendered, and the "API" is plain JSON files under `/api/v1/`.

## Principles

See [CONTRIBUTING.md](CONTRIBUTING.md) for the editorial rules: neutral voice, a separate grade for each claim, real sources only, no harmful advice, and no naming of private people.

## Licences

- Code: [AGPL-3.0-or-later](LICENSE)
- Original text and data: [CC BY-SA 4.0](LICENSE-CONTENT.txt)
- Basemap: Protomaps build of OpenStreetMap data (ODbL); fonts Noto Sans (OFL); sprites Protomaps (BSD-3-Clause)
- Boundaries: Natural Earth (public domain), India point-of-view edition
