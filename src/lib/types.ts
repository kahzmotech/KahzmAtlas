// Shapes of the compiled data (see scripts/build-data.mjs and data/schema/).

export type Grade = 'A' | 'B' | 'C' | 'D' | 'E' | 'U';
export type EntryType = 'being' | 'legend' | 'phenomenon' | 'place' | 'practice' | 'organization' | 'document' | 'case';
export type Status = 'living_belief' | 'historical_belief' | 'modern_fiction_born' | 'confirmed_hoax' | 'real_mythologized';

export interface Claim {
	id: string;
	text: string;
	category: string;
	grade: Grade;
	sources: string[];
	locator?: string;
	verify?: string;
}

export interface Entry {
	id: string;
	type: EntryType;
	title: string;
	aliases?: { name: string; lang: string; note?: string }[];
	classification?: string;
	summary?: string;
	status: Status;
	traditions?: string[];
	regions: { geo: string; precision: string }[];
	places?: { name: string; lat: number; lon: number; precision: string; coord_source: string }[];
	first_attested?: { year?: number | null; note?: string; sources?: string[] };
	motifs?: string[];
	wikidata?: string | null;
	threat_level?: string;
	claims: Claim[];
	prescriptions?: { kind: string; text: string; sources: string[]; locator?: string }[];
	timeline?: { year?: number; date?: string; circa?: boolean; label: string; sources: string[] }[];
	media?: { file: string; license: string; credit: string; caption?: string; source_url?: string; license_url?: string }[];
	related?: string[];
	review: { status: 'draft' | 'in_review' | 'reviewed'; by?: string; date?: string; notes?: string };
	// derived at build time
	file: string;
	body_html: string;
	grade: Grade;
	related_all: string[];
	source_ids: string[];
}

export interface Source {
	id: string;
	kind: string;
	title: string;
	author?: string[];
	year: number | null;
	date?: string;
	container?: string;
	publisher?: string;
	volume?: string;
	issue?: string;
	pages?: string;
	doi?: string;
	isbn?: string;
	pmid?: string;
	url?: string;
	archive_url?: string;
	public_domain?: boolean;
	license?: string;
	reliability: Grade;
	verified?: { how: string; date: string };
	notes?: string;
}

export interface Tradition {
	id: string;
	name: string;
	description?: string;
}

export interface Region {
	code: string;
	name: string;
	aliases?: { name: string; lang: string }[];
	level: string;
	parent?: string;
	wikidata?: string;
	bbox?: [number, number, number, number];
	boundary: { file: string; source: string; license: string };
	basemap?: { file: string; source: string; license: string };
	intro?: string;
	entry_ids: string[];
	counts: Record<EntryType, number>;
	total: number;
}

export interface Atlas {
	built_at: string;
	entries: Entry[];
	sources: Record<string, Source>;
	traditions: Record<string, Tradition>;
	regions: (Region & { geometry: unknown })[];
}

/** Card-sized entry for lists, the map panel and client-side filters. */
export type EntryCard = Pick<Entry, 'id' | 'type' | 'title' | 'summary' | 'status' | 'grade' | 'traditions' | 'regions' | 'review'> & {
	era: number | null;
	image: string | null;
	has_point: boolean;
};
