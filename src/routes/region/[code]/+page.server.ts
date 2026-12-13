import { error } from '@sveltejs/kit';
import { atlas, regionSummary } from '#lib/server/atlas.js';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => atlas.regions.map((r) => ({ code: r.code }));

export const load: PageServerLoad = ({ params }) => {
	const summary = regionSummary(params.code);
	if (!summary) error(404, `No region ${params.code} yet`);
	return summary;
};
