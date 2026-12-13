import { atlas, regionSummary, toCard } from '#lib/server/atlas.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	cards: atlas.entries.map(toCard),
	traditions: Object.values(atlas.traditions),
	regions: atlas.regions.map((r) => regionSummary(r.code)!)
});
