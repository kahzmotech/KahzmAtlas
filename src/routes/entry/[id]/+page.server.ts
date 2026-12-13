import { error } from '@sveltejs/kit';
import { atlas, entryById, toCard } from '#lib/server/atlas.js';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => atlas.entries.map((e) => ({ id: e.id }));

export const load: PageServerLoad = ({ params }) => {
	const entry = entryById.get(params.id);
	if (!entry) error(404, 'No such file');
	const traditions = (entry.traditions ?? []).map((t) => atlas.traditions[t]).filter(Boolean);
	// Entries sharing a tradition or motif code: a first, data-driven "similar across cultures".
	const similar = atlas.entries
		.filter((o) => o.id !== entry.id && !entry.related_all.includes(o.id))
		.map((o) => ({
			card: toCard(o),
			shared: [
				...(o.traditions ?? []).filter((t) => entry.traditions?.includes(t)).map((t) => atlas.traditions[t]?.name ?? t),
				...(o.motifs ?? []).filter((m) => entry.motifs?.includes(m)).map((m) => `motif ${m}`)
			]
		}))
		.filter((x) => x.shared.length);
	return {
		entry,
		sources: entry.source_ids.map((id) => atlas.sources[id]),
		traditions,
		related: entry.related_all.map((id) => toCard(entryById.get(id)!)),
		similar,
		regionNames: Object.fromEntries(atlas.regions.map((r) => [r.code, r.name])),
		builtAt: atlas.built_at
	};
};
