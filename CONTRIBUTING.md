# Contributing to KahzmAtlas

Thank you for helping. KahzmAtlas is only useful for research if every claim can be checked, so the editorial rules below matter more than the number of entries.

## The rules

1. **Separate belief, record and verification.** Each claim is its own record with its own source(s) and evidence grade.
2. **Attribute, never assert.** Write "In Gujarati tradition, the Churel is said to…", never "The Churel…". Don't mock believers. Describe religious context respectfully and cite it.
3. **Real sources only.** Every source must exist and be findable. Add a `verified` note saying how you checked the record (Open Library, Crossref DOI, PubMed, archive.org item, Wikipedia revision ID). If you are unsure about a fact, add a `verify:` note on the claim and grade it `U`. Never invent a citation, page number or Wikidata ID.
4. **Grades follow sources.** A claim can't be graded higher than its best source's `reliability`, and the build fails if it is. `E` (debunked) needs the debunking source.
5. **Traditional practice is not advice.** Record dos, don'ts and wards as `prescriptions`, attributed to a source. Never record anything that could physically harm a reader, such as dangerous rituals, ingestion, self-harm "tests" or trespass instructions.
6. **Protect private people.** Don't name living private individuals connected to cases, and don't reproduce private petitions or letters.
7. **Summaries and links, not copies.** Paraphrase sources. Short quotations only, with attribution. Wikipedia is a starting point (grade C): follow its citations and cite those instead.
8. **Images** only from Wikimedia Commons, public-domain archives, or with an explicit open licence, stored per image.

## Workflow

```bash
npm install
npm run data:check      # validates everything and lists open VERIFY notes
npm run dev             # http://localhost:5173
```

1. Copy `data/entries/_TEMPLATE.md.txt` to `data/entries/<types>/<slug>.md`.
2. Add any new sources as `data/sources/<author-year>.yaml`.
3. Run `npm run data:check` until it passes.
4. Open a pull request. An editor checks the sources, sets the grades and changes `review.status` to `reviewed`.

Automated harvesters (`pipeline/`) only write to `pipeline/staging/`, which is never committed. Their output is a list of candidates for a person to research, not entries.

## Licences

By contributing you agree that code is licensed AGPL-3.0-or-later and text CC BY-SA 4.0.
