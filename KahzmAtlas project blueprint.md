# KahzmAtlas: project blueprint

Dec 13, 2026 · @Kahzmous

## Vision and scope

KahzmAtlas is a free, fully open-source research encyclopedia of folklore, urban legends, supernatural beings, paranormal claims and secret-organization lore. You open it on a world map, click a region, and get every documented belief tied to that place, past and present. Each entry reads like a declassified case file, and every claim cites its source and carries an evidence grade.

**Who it serves:** folklorists, anthropologists, historians, writers, game designers and curious readers who need citations, not hype.

**What it covers, as entry types:**

- **Being**: a creature or spirit (Wendigo, Kitsune, Churel, Banshee).
- **Legend**: a story or urban legend (Bloody Mary, the Vanishing Hitchhiker).
- **Phenomenon**: a reported event class (ball lightning, poltergeists, UAP sightings).
- **Place**: a haunted or sacred site (Bhangarh Fort, Aokigahara, Hoia-Baciu forest).
- **Practice**: a ritual, charm, ward or taboo (nazar, salt lines, iron against fae).
- **Organization**: a real or alleged secret group (Freemasons, Illuminati of Bavaria, Project Blue Book).
- **Document**: a primary source (a grimoire, a court record, a declassified file, a FOIA release).
- **Case**: a specific dated incident (Enfield poltergeist 1977, Roswell 1947).

**Out of scope:** instructions that could cause real harm (dangerous rituals, drug use, self-harm 'tests'), and doxxing of living private people tied to cases.

## Core principles

The atlas is only useful for research if it separates three things: what people believe, what documents record, and what has been verified. Every claim is stored separately with its own grade.

**Evidence grade, per claim:**

| Grade | Label | Meaning |
| --- | --- | --- |
| A | Documented primary | Contemporary primary record: court file, church register, newspaper of the day, declassified document |
| B | Scholarly | Peer-reviewed folklore, anthropology or history work; standard motif indexes |
| C | Secondary | Encyclopedias, reputable journalism, regional collections |
| D | Anecdotal | Oral testimony, forums, single-witness accounts |
| E | Debunked | Shown to be a hoax, misidentification or later invention, with the debunking source cited |
| U | Unverified | Not yet reviewed |

**Status, per entry:** Living belief · Historical belief · Revived / modern fiction-born (creepypasta, e.g. Slender Man) · Confirmed hoax · Real organization / event with mythologized claims.

**Neutral voice.** Entries describe beliefs in attribution form ('In Gujarati tradition, the Churel is said to…'). They never state supernatural claims as fact or mock believers. Religious context is described respectfully and sourced.

**Dos, don'ts and precautions** are recorded as *traditional prescriptions*, labelled 'Traditional practice, as described by \[source\]'. No entry gives advice that could physically harm a reader.

**Licensing.** Code: AGPL-3.0 or MIT. Original text: CC BY-SA 4.0. Data from Wikidata is CC0 and from Wikipedia CC BY-SA, both reusable with attribution. Images only from Wikimedia Commons, public-domain archives or with an explicit open license, with the license stored per image.

**Scraping ethics.** Respect robots.txt and site terms, rate-limit, identify the bot with a contact URL, prefer official APIs and data dumps, and store summaries plus links rather than copying full copyrighted text.

## Open-source stack

Every piece of this stack is open source and runs at no cost. The key choice is a **static-first** design: the database is compiled into files at build time, so the whole site can be hosted free with no server to pay for.

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend framework | SvelteKit or Astro (static output) | Fast, small bundles, builds to plain files |
| Map | MapLibre GL JS | Open fork of Mapbox GL; vector maps with no API key |
| Map tiles | Protomaps PMTiles (from OpenStreetMap) | One file served from static hosting; no tile server |
| Region boundaries | Natural Earth + geoBoundaries (GeoJSON) | Public domain / open country and province shapes |
| Search | Pagefind or MiniSearch | Full-text search running in the browser |
| Database (source of truth) | Git repo of Markdown + YAML entries, validated by JSON Schema | Every edit reviewable as a pull request; full history |
| Database (query) | SQLite + SpatiaLite, or DuckDB, built in CI | Spatial and relational queries; can ship to browser via sql.js / DuckDB-WASM |
| Scraping | Python: httpx, Scrapy, trafilatura, SPARQLWrapper | Polite crawlers, clean text extraction, Wikidata queries |
| Enrichment (optional) | spaCy, plus a local open-weight LLM via Ollama | Entity and place extraction to draft entries for human review |
| Images | Wikimedia Commons API; sharp for thumbnails | Open licenses with metadata |
| CI / automation | GitHub Actions or Codeberg / Forgejo Actions | Scheduled scrapes and rebuilds for free |
| Graph view | Cytoscape.js or Sigma.js | Links between beings, regions, religions and sources |
| Timeline | vis-timeline | Interactive time axis for cases and documents |

If the project later needs user accounts or comments, add **Supabase** (open source, self-hostable) or **PocketBase** (single Go binary) on a free tier.

## Data model

Each entry is one Markdown file with a YAML header. Claims, sources and places are separate objects, so one source can back many claims and one being can live in many regions.

**Core tables:** `entries`, `aliases` (names in each language and script), `places` (point or polygon, with a precision level), `claims`, `sources`, `media`, `relations` (entry to entry), `traditions` (religion or culture), `motifs` (Thompson Motif Index and ATU tale-type codes), `revisions`.

Example entry file, `entries/beings/churel.md`:

```yaml
id: being-churel
type: being
title: Churel
aliases:
  - {name: चुड़ैल, lang: hi}
  - {name: Chudail, lang: en}
classification: female revenant spirit
status: living_belief
traditions: [hindu-folk, punjabi-folk, gujarati-folk]
regions:
  - {geo: IN-GJ, precision: state}
  - {geo: PK-PB, precision: state}
first_attested: {year: null, note: "medieval oral tradition"}
motifs: [E422.1.1, G263]
wikidata: Q1088536
threat_level: hostile   # as described in tradition
claims:
  - text: "Said to appear as a beautiful woman with backward-turned feet."
    category: appearance
    grade: B
    sources: [crooke-1896]
  - text: "Believed to arise from a woman who died in childbirth or under mistreatment."
    category: origin
    grade: B
    sources: [crooke-1896]
prescriptions:          # traditional dos and don'ts, attributed
  - kind: ward
    text: "Traditional burial rites were modified to prevent the spirit's return."
    sources: [crooke-1896]
media:
  - {file: commons:Example.jpg, license: CC-BY-SA-4.0, credit: "..."}
related: [being-pontianak, being-la-llorona]
review: {status: reviewed, by: editor-handle, date: 2027-01-10}
```

Example source record: `{id: crooke-1896, kind: book, title: "The Popular Religion and Folk-Lore of Northern India", author: "William Crooke", year: 1896, url: archive.org link, public_domain: true, reliability: B}`.

The Wikidata QID above is a placeholder: confirm each ID against Wikidata before committing.

## Data collection pipeline

Nothing scraped goes live automatically: machines draft, humans review. Raw data lands in a staging folder, gets normalized and deduplicated, and becomes a pull request that an editor grades before merge.

**Open sources to start with (prefer APIs and dumps over scraping):**

| Source | What it gives | Access |
| --- | --- | --- |
| Wikidata | Legendary creatures, folklore items, places, QIDs, coordinates, links | SPARQL endpoint, CC0 |
| Wikipedia (all languages) | Summaries and reference lists to follow up | REST API / dumps, CC BY-SA |
| Wikimedia Commons | Images with licenses | API |
| Internet Archive / Project Gutenberg | Public-domain folklore collections, old newspapers and travel accounts | APIs, public domain |
| HathiTrust | Public-domain scholarly books | Full-text search API |
| Chronicling America (US Library of Congress) | Historical US newspapers for dated cases | Open API |
| Trove (Australia), Europeana, Gallica (France) | Regional archives and newspapers | APIs, check per-item rights |
| CIA CREST reading room, FBI Vault, US National Archives, UK National Archives | Declassified files on UFO programs, psychic research (e.g. Stargate) and secret-org investigations | Public web; download PDFs, then OCR |
| The Black Vault | Large FOIA document archive | Public web; respect terms |
| Thompson Motif Index, ATU index | Motif and tale-type codes for cross-cultural comparison | Reference |
| OpenStreetMap / Natural Earth | Place names and boundaries | ODbL / public domain |

**Pipeline stages:**

1. **Harvest**: scheduled jobs run SPARQL queries and API calls; crawlers fetch allowed pages and declassified PDFs.
2. **Extract**: trafilatura for article text, Tesseract or OCRmyPDF for scanned files.
3. **Normalize**: map to the schema, geocode places with Nominatim (self-hosted or rate-limited), attach Wikidata QIDs.
4. **Deduplicate**: merge by QID and alias similarity (rapidfuzz).
5. **Draft**: optional local LLM writes a neutral summary and proposes claims, each tied to a quoted source span.
6. **Review**: an editor checks sources, sets grades, and approves the pull request.
7. **Build**: CI validates schema, compiles SQLite / JSON / PMTiles and search index, and deploys.

A draft the editor rejects goes back to staging with a note; it never reaches the live site.

## Map and dossier interface

The map is the front door; the dossier is where the research happens. The look is a declassified archive: off-white paper, typewriter headings, redaction bars that reveal on hover, 'FILE NO.' stamps, and evidence grades as colored stamps.

**Map view**

- World map with country, then state or province, then city zoom levels; click a region to open its panel.
- Heatmap layer of entry density, plus clustered pins for exact places and cases.
- Filters: entry type, tradition or religion, era (time slider), status (living, historical, hoax), evidence grade, threat level as described in tradition.
- 'Migration' lines showing how a legend or motif spread between regions.

**Region panel:** counts by type, top beings and legends, dominant traditions, a timeline of documented cases, and 'still believed today' versus 'historical only'.

**Dossier page (one per entry), as tabs:**

1. **Summary**: file header with classification, region, tradition, status, first attestation, overall grade.
2. **Description**: appearance, behavior, origin story, each claim with its grade stamp and footnote.
3. **Traditional dos, don'ts and precautions**: attributed, never stated as advice.
4. **Religion and culture**: the tradition's context and how believers understand it.
5. **History and timeline**: first mentions, changes over time, notable cases.
6. **Evidence and debunking**: what supports it, what disproves it, known hoaxes.
7. **Related**: similar beings across cultures (shared motif codes), shown as a network graph.
8. **Sources**: full bibliography with links, archive copies, and license info for every image.
9. **Revision history**: who changed what and when, linked to the Git commit.

**Research tools:** compare two entries side by side, cite this entry (BibTeX, APA, Chicago), export filtered results as CSV or JSON, a public read-only API, and permanent URLs per entry and per claim.

## Free hosting

Because the site builds to static files, it can be hosted for free; check each provider's current free-tier limits before launch, since they change.

| Need | Free option | Note |
| --- | --- | --- |
| Code repository | GitHub, or Codeberg (non-profit, Forgejo) | Codeberg if you want a fully open-source host |
| Static site | GitHub Pages, Cloudflare Pages, Netlify, Codeberg Pages | All serve the compiled site and PMTiles file |
| Large files (tiles, images, DB) | Cloudflare R2 free tier, or GitHub Releases assets | PMTiles needs HTTP range requests, which R2 supports |
| Scheduled scraping | GitHub Actions cron | Keep jobs short and polite |
| Optional backend | Supabase or PocketBase free tier, or a free VPS tier | Only for accounts, comments, submissions |
| Long-term archive | Internet Archive and Zenodo (gives a citable DOI per release) | Makes the dataset citable in papers |

**Fully self-hosted path, if you want zero third-party platforms:** a small VPS running Forgejo, Caddy, PocketBase and a Protomaps tile file. This costs a few dollars a month rather than nothing.

## Roadmap

Start narrow: one region done to research grade proves the schema and the review process before any automation.

&#91;embedded content: roadmap · 5 phases, 4 gates\]

Each phase starts only when the gate above it is met; quality of sources matters more than entry count.

## Master continuation prompt

Paste this at the start of any new chat (or save it as a project instruction or CLAUDE.md file in the repo). Replace the bracketed parts each time.

```markdown
You are my senior engineer and research lead on "KahzmAtlas", a free, fully open-source,
map-based research encyclopedia of folklore, urban legends, supernatural beings, paranormal
cases, secret organizations and declassified documents, worldwide and across all of history.

NON-NEGOTIABLE PRINCIPLES
1. Open source only: every library, tool, data source and host must be open source or openly
   licensed, and free to run. Flag anything that is not.
2. Research-grade: every claim is a separate record with its own source(s) and an evidence
   grade: A documented primary, B scholarly, C secondary, D anecdotal, E debunked, U unverified.
   Entries have a status: living belief, historical belief, modern/fiction-born, confirmed hoax,
   or real org/event with mythologized claims.
3. Neutral voice: describe beliefs in attribution form ("In X tradition, it is said..."). Never
   assert supernatural claims as fact; never mock believers. Treat religions respectfully.
4. Dos, don'ts and precautions are recorded as attributed traditional practice, never as advice,
   and never include anything that could physically harm a reader.
5. Licensing: code AGPL-3.0 (or MIT), text CC BY-SA 4.0, images only with a stored open license.
6. Scraping ethics: prefer APIs and dumps (Wikidata SPARQL, Wikipedia API, Internet Archive,
   Chronicling America, CIA CREST, FBI Vault, national archives). Respect robots.txt and terms,
   rate-limit, identify the bot, store summaries + links, not full copyrighted text.
7. Machines draft, humans review: nothing scraped goes live without an editor's approval.

STACK (keep unless I approve a change)
- Frontend: SvelteKit (static adapter) + MapLibre GL JS + Protomaps PMTiles + Natural Earth /
  geoBoundaries GeoJSON. Search: Pagefind. Graph: Cytoscape.js. Timeline: vis-timeline.
- Data source of truth: Git repo of Markdown + YAML entries validated by JSON Schema.
- Build: CI compiles entries to SQLite (SpatiaLite) + JSON + search index, deploys static site.
- Pipeline: Python (httpx, Scrapy, trafilatura, SPARQLWrapper, OCRmyPDF, rapidfuzz, spaCy),
  optional local LLM via Ollama for drafting only.
- Hosting: GitHub/Codeberg + GitHub Pages or Cloudflare Pages; large files on R2 or Releases;
  GitHub Actions cron for scraping; Zenodo for citable dataset releases.

DATA MODEL
Entry types: being, legend, phenomenon, place, practice, organization, document, case.
Tables: entries, aliases (multilingual), places (point/polygon + precision), claims (text,
category, grade, source ids), sources (bibliographic record + reliability + URL + archive URL),
media (file, license, credit), relations, traditions, motifs (Thompson / ATU codes), revisions.

UI
- World map -> click region -> panel with counts, top entries, traditions, timeline, living vs
  historical. Filters: type, tradition, era slider, status, grade. Heatmap + clustered pins.
- Dossier page styled as a declassified file (paper texture, typewriter headings, grade stamps,
  hover-to-reveal redactions) with tabs: Summary, Description, Traditional dos/don'ts,
  Religion & culture, History & timeline, Evidence & debunking, Related (graph), Sources,
  Revision history.
- Research tools: compare entries, cite (BibTeX/APA/Chicago), CSV/JSON export, read-only API,
  permalinks per entry and per claim. Accessible (WCAG AA), mobile-friendly, dark mode.

CURRENT STATE
[paste: repo link or file tree, what's done, what's broken]

TODAY'S TASK
[e.g. "Build phase 1: repo scaffold, JSON Schema, 10 seed entries for India, and the map page"]

HOW TO WORK
- Ask me at most 3 questions only if a decision is genuinely mine; otherwise choose and say why.
- Give complete, runnable files with paths, not fragments. Include install and run commands.
- After code, list: what to test, what's next, and any licensing or ethics risk you noticed.
- When writing sample entries, use real, checkable sources with full citations. If unsure a
  source or ID is real, mark it [VERIFY] instead of inventing it.
```
