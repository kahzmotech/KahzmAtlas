// Server-only (build-time) access to the compiled atlas. Run `npm run data` first.
import atlasJson from './generated/atlas.json';
import type { Atlas, Entry, EntryCard } from '#lib/types.js';

export const atlas = atlasJson as unknown as Atlas;

export const entryById = new Map(atlas.entries.map((e) => [e.id, e]));

/** Earliest dated year we hold for an entry, used by the era filter. */
function era(e: Entry): number | null {
	const years = [
		e.first_attested?.year ?? null,
		...(e.timeline ?? []).map((t) => t.year ?? (t.date ? Number.parseInt(t.date, 10) : null))
	].filter((y): y is number => typeof y === 'number' && !Number.isNaN(y));
	return years.length ? Math.min(...years) : null;
}

export function toCard(e: Entry): EntryCard {
	return {
		id: e.id,
		type: e.type,
		title: e.title,
		summary: e.summary,
		status: e.status,
		grade: e.grade,
		traditions: e.traditions,
		regions: e.regions,
		review: e.review,
		era: era(e),
		image: e.media?.[0]?.file.replace('.jpg', '-sm.jpg') ?? null,
		has_point: (e.places ?? []).length > 0
	};
}

export function regionSummary(code: string) {
	const r = atlas.regions.find((x) => x.code === code);
	if (!r) return null;
	const { geometry, ...region } = r;
	const entries = region.entry_ids.map((id) => entryById.get(id)!);
	const traditionCounts = new Map<string, number>();
	for (const e of entries) for (const t of e.traditions ?? []) traditionCounts.set(t, (traditionCounts.get(t) ?? 0) + 1);
	const timeline = entries
		.flatMap((e) => (e.timeline ?? []).map((t) => ({ ...t, entry_id: e.id, entry_title: e.title, sort: t.year ?? Number.parseInt(t.date ?? '0', 10) })))
		.sort((a, b) => a.sort - b.sort);
	return {
		region,
		cards: entries.map(toCard),
		traditions: [...traditionCounts]
			.sort((a, b) => b[1] - a[1])
			.map(([id, n]) => ({ id, name: atlas.traditions[id]?.name ?? id, n })),
		living: entries.filter((e) => e.status === 'living_belief').length,
		historical: entries.filter((e) => e.status === 'historical_belief').length,
		timeline
	};
}
