#!/usr/bin/env node
// Compile data/ (Markdown + YAML, the source of truth) into the files the site serves.
//   node scripts/build-data.mjs           validate, then write outputs
//   node scripts/build-data.mjs --check   validate only (use in CI on every pull request)
//
// Outputs (all generated, never edit by hand):
//   src/lib/server/generated/atlas.json   everything, for prerendering pages
//   static/data/entries.geojson           one point per entry place, for the map
//   static/data/regions.geojson           region boundaries with entry counts
//   static/api/v1/...                     the public read-only API (JSON + CSV)

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync, existsSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as yaml from 'js-yaml';
import matter from 'gray-matter';
import { Marked } from 'marked';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_ONLY = process.argv.includes('--check');
const GRADES = ['A', 'B', 'C', 'D', 'E', 'U'];

const errors = [];
const warnings = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);

function walk(dir, ext) {
	const out = [];
	for (const name of readdirSync(dir).sort()) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) out.push(...walk(p, ext));
		else if (name.endsWith(ext)) out.push(p);
	}
	return out;
}
const rel = (p) => relative(ROOT, p);
// js-yaml turns unquoted dates into Date objects; the schemas expect strings.
const loadYaml = (text) => JSON.parse(JSON.stringify(yaml.load(text, { schema: yaml.CORE_SCHEMA })));

// ---------- schemas
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const schema = (n) => JSON.parse(readFileSync(join(ROOT, 'data/schema', n), 'utf8'));
const validateEntry = ajv.compile(schema('entry.schema.json'));
const validateSource = ajv.compile(schema('source.schema.json'));
const validateRegion = ajv.compile(schema('region.schema.json'));
const report = (file, v) =>
	(v.errors ?? []).forEach((e) => fail(file, `${e.instancePath || '(root)'} ${e.message}`));

// ---------- sources
const sources = new Map();
for (const f of walk(join(ROOT, 'data/sources'), '.yaml')) {
	const s = loadYaml(readFileSync(f, 'utf8'));
	if (!validateSource(s)) report(rel(f), validateSource);
	else if (`${s.id}.yaml` !== f.split('/').pop()) fail(rel(f), `file name must be ${s.id}.yaml`);
	else if (sources.has(s.id)) fail(rel(f), `duplicate source id ${s.id}`);
	else sources.set(s.id, s);
}

// ---------- traditions
const traditions = new Map();
for (const t of loadYaml(readFileSync(join(ROOT, 'data/traditions.yaml'), 'utf8'))) {
	if (!t.id || !t.name) fail('data/traditions.yaml', `tradition needs id and name: ${JSON.stringify(t)}`);
	else traditions.set(t.id, t);
}

// ---------- regions
const regions = new Map();
for (const f of walk(join(ROOT, 'data/regions'), '.yaml')) {
	const r = loadYaml(readFileSync(f, 'utf8'));
	if (!validateRegion(r)) { report(rel(f), validateRegion); continue; }
	const geo = JSON.parse(readFileSync(join(ROOT, r.boundary.file), 'utf8'));
	regions.set(r.code, { ...r, geometry: geo.features[0].geometry });
}

// ---------- entries
const md = new Marked({ gfm: true });
const entries = new Map();
for (const f of walk(join(ROOT, 'data/entries'), '.md')) {
	const { data, content } = matter(readFileSync(f, 'utf8'), {
		engines: { yaml: (s) => loadYaml(s) }
	});
	if (!validateEntry(data)) { report(rel(f), validateEntry); continue; }
	const file = rel(f);
	const expectedDir = { case: 'cases', being: 'beings', legend: 'legends', place: 'places', practice: 'practices', phenomenon: 'phenomena', organization: 'organizations', document: 'documents' }[data.type];
	if (!file.startsWith(`data/entries/${expectedDir}/`)) fail(file, `a ${data.type} belongs in data/entries/${expectedDir}/`);
	if (!data.id.startsWith(`${data.type}-`)) fail(file, `id must start with "${data.type}-"`);
	if (entries.has(data.id)) fail(file, `duplicate entry id ${data.id}`);
	entries.set(data.id, { ...data, file, body_md: content.trim(), body_html: md.parse(content.trim()) });
}

// ---------- referential integrity
for (const e of entries.values()) {
	const cite = (ids, where) =>
		ids.forEach((id) => sources.has(id) || fail(e.file, `${where} cites unknown source "${id}"`));
	const claimIds = new Set();
	for (const c of e.claims) {
		if (claimIds.has(c.id)) fail(e.file, `duplicate claim id "${c.id}"`);
		claimIds.add(c.id);
		cite(c.sources, `claim ${c.id}`);
		if (c.grade === 'E' && !c.sources.length) fail(e.file, `claim ${c.id}: grade E needs the debunking source`);
		// A claim cannot be graded higher than its best source allows.
		const best = Math.min(...c.sources.map((id) => GRADES.indexOf(sources.get(id)?.reliability ?? 'U')));
		if (['A', 'B', 'C', 'D'].includes(c.grade) && GRADES.indexOf(c.grade) < best)
			fail(e.file, `claim ${c.id}: grade ${c.grade} is higher than its best source (${GRADES[best]})`);
		if (c.verify) warnings.push(`${e.file}#${c.id}: VERIFY ${c.verify}`);
	}
	for (const m of e.media ?? [])
		for (const f of [m.file, m.file.replace('.jpg', '-sm.jpg')])
			if (!existsSync(join(ROOT, 'static/img', f))) fail(e.file, `missing image static/img/${f}`);
	(e.prescriptions ?? []).forEach((p, i) => cite(p.sources, `prescription ${i + 1}`));
	(e.timeline ?? []).forEach((t, i) => cite(t.sources, `timeline item ${i + 1}`));
	if (e.first_attested?.sources) cite(e.first_attested.sources, 'first_attested');
	(e.traditions ?? []).forEach((t) => traditions.has(t) || fail(e.file, `unknown tradition "${t}"`));
	(e.related ?? []).forEach((r) => entries.has(r) || fail(e.file, `related entry "${r}" does not exist`));
	e.regions.forEach((r) => regions.has(r.geo) || fail(e.file, `region "${r.geo}" has no data/regions/${r.geo}.yaml`));
	if (e.review.status !== 'reviewed') warnings.push(`${e.file}: review status is "${e.review.status}"`);
}

if (warnings.length && process.argv.includes('--verbose')) warnings.forEach((w) => console.warn('warn ', w));
if (errors.length) {
	errors.forEach((e) => console.error('error', e));
	console.error(`\n${errors.length} error(s). Nothing was written.`);
	process.exit(1);
}
console.log(`ok: ${entries.size} entries, ${sources.size} sources, ${regions.size} regions, ${traditions.size} traditions (${warnings.length} open review notes; --verbose to list)`);
if (CHECK_ONLY) process.exit(0);

// ---------- derived fields
// Overall grade: the median grade of the claims graded A-D. E and U claims do not pull it either way.
function overallGrade(claims) {
	const g = claims.map((c) => c.grade).filter((x) => 'ABCD'.includes(x)).map((x) => GRADES.indexOf(x)).sort();
	return g.length ? GRADES[g[Math.floor((g.length - 1) / 2)]] : 'U';
}
// Related entries in both directions, so a link added on one side shows on both.
const backlinks = new Map([...entries.keys()].map((id) => [id, new Set()]));
for (const e of entries.values()) for (const r of e.related ?? []) backlinks.get(r).add(e.id);

const list = [...entries.values()]
	.map((e) => ({
		...e,
		grade: overallGrade(e.claims),
		related_all: [...new Set([...(e.related ?? []), ...backlinks.get(e.id)])],
		source_ids: [...new Set([
			...e.claims.flatMap((c) => c.sources),
			...(e.prescriptions ?? []).flatMap((p) => p.sources),
			...(e.timeline ?? []).flatMap((t) => t.sources),
			...(e.first_attested?.sources ?? [])
		])]
	}))
	.sort((a, b) => a.title.localeCompare(b.title));

const regionList = [...regions.values()].map((r) => {
	const inRegion = list.filter((e) => e.regions.some((x) => x.geo === r.code));
	const counts = Object.fromEntries(['being', 'legend', 'phenomenon', 'place', 'practice', 'organization', 'document', 'case'].map((t) => [t, inRegion.filter((e) => e.type === t).length]));
	return { ...r, entry_ids: inRegion.map((e) => e.id), counts, total: inRegion.length };
});

// ---------- write
const write = (p, data) => {
	const full = join(ROOT, p);
	mkdirSync(dirname(full), { recursive: true });
	writeFileSync(full, typeof data === 'string' ? data : JSON.stringify(data));
};
const builtAt = new Date().toISOString();

write('src/lib/server/generated/atlas.json', {
	built_at: builtAt,
	entries: list,
	sources: Object.fromEntries(sources),
	traditions: Object.fromEntries(traditions),
	regions: regionList
});

write('static/data/entries.geojson', {
	type: 'FeatureCollection',
	features: list.flatMap((e) =>
		(e.places ?? []).map((p) => ({
			type: 'Feature',
			geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
			properties: { id: e.id, title: e.title, type: e.type, status: e.status, grade: e.grade, place: p.name, precision: p.precision, traditions: (e.traditions ?? []).join(' ') }
		}))
	)
});
write('static/data/regions.geojson', {
	type: 'FeatureCollection',
	features: regionList.map((r) => ({ type: 'Feature', geometry: r.geometry, properties: { code: r.code, name: r.name, total: r.total } }))
});

write('static/data/region-points.geojson', {
	type: 'FeatureCollection',
	features: regionList.map((r) => {
		const [w, s, e, n] = r.bbox ?? [0, 0, 0, 0];
		return { type: 'Feature', geometry: { type: 'Point', coordinates: [(w + e) / 2, (s + n) / 2] }, properties: { code: r.code, name: r.name, total: r.total } };
	})
});

// Public read-only API. Strip build-only fields.
const publicEntry = ({ body_html, file, related_all, source_ids, ...e }) => ({ ...e, related: related_all, sources: source_ids.map((id) => sources.get(id)), permalink: `/entry/${e.id}` });
rmSync(join(ROOT, 'static/api'), { recursive: true, force: true });
write('static/api/v1/index.json', {
	name: 'KahzmAtlas read-only API',
	version: 1,
	built_at: builtAt,
	license: { text: 'CC-BY-SA-4.0', code: 'AGPL-3.0-or-later' },
	endpoints: ['/api/v1/entries.json', '/api/v1/entries/{id}.json', '/api/v1/entries.csv', '/api/v1/sources.json', '/api/v1/regions.json']
});
write('static/api/v1/entries.json', list.map((e) => ({ id: e.id, type: e.type, title: e.title, summary: e.summary, status: e.status, grade: e.grade, regions: e.regions.map((r) => r.geo), traditions: e.traditions ?? [], wikidata: e.wikidata ?? null, review: e.review.status })));
for (const e of list) write(`static/api/v1/entries/${e.id}.json`, publicEntry(e));
write('static/api/v1/sources.json', [...sources.values()]);
write('static/api/v1/regions.json', regionList.map(({ geometry, ...r }) => r));

const csvCell = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
const csvRows = [['entry_id', 'entry_title', 'type', 'status', 'claim_id', 'category', 'grade', 'claim', 'sources', 'permalink']];
for (const e of list) for (const c of e.claims) csvRows.push([e.id, e.title, e.type, e.status, c.id, c.category, c.grade, c.text, c.sources.join(' '), `/entry/${e.id}#${c.id}`]);
write('static/api/v1/entries.csv', csvRows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n');

console.log(`wrote atlas.json, map GeoJSON and API (${list.length} entries, ${csvRows.length - 1} claims)`);
