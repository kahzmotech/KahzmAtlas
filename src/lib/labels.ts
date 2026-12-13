import type { EntryType, Grade, Status } from './types';

export const GRADE_LABEL: Record<Grade, string> = {
	A: 'Documented primary',
	B: 'Scholarly',
	C: 'Secondary',
	D: 'Anecdotal',
	E: 'Debunked',
	U: 'Unverified'
};

export const GRADE_MEANING: Record<Grade, string> = {
	A: 'Contemporary primary record: court file, register, newspaper of the day, declassified document',
	B: 'Peer-reviewed folklore, anthropology or history; standard motif indexes',
	C: 'Encyclopedias, reputable journalism, regional collections',
	D: 'Oral testimony, forums, single-witness accounts',
	E: 'Shown to be a hoax, misidentification or later invention, with the debunking source cited',
	U: 'Not yet reviewed'
};

export const STATUS_LABEL: Record<Status, string> = {
	living_belief: 'Living belief',
	historical_belief: 'Historical belief',
	modern_fiction_born: 'Modern / fiction-born',
	confirmed_hoax: 'Confirmed hoax',
	real_mythologized: 'Real event, mythologized'
};

export const TYPE_LABEL: Record<EntryType, string> = {
	being: 'Being',
	legend: 'Legend',
	phenomenon: 'Phenomenon',
	place: 'Place',
	practice: 'Practice',
	organization: 'Organization',
	document: 'Document',
	case: 'Case'
};

export const TYPE_PLURAL: Record<EntryType, string> = {
	being: 'Beings',
	legend: 'Legends',
	phenomenon: 'Phenomena',
	place: 'Places',
	practice: 'Practices',
	organization: 'Organizations',
	document: 'Documents',
	case: 'Cases'
};

/** Pin colours per entry type, chosen to keep 3:1 contrast against the paper basemap. */
export const TYPE_COLOR: Record<EntryType, string> = {
	being: '#8b1e3f',
	legend: '#1f4e79',
	phenomenon: '#6a3d9a',
	place: '#7a4b00',
	practice: '#1b6e3a',
	organization: '#333333',
	document: '#5b5b00',
	case: '#b03a00'
};

export const PRESCRIPTION_LABEL: Record<string, string> = {
	do: 'Traditional "do"',
	dont: 'Traditional "don\'t"',
	ward: 'Ward',
	ritual: 'Ritual',
	taboo: 'Taboo',
	precaution: 'Precaution'
};

export const fileNo = (id: string) => {
	// Stable, human-friendly file number derived from the permanent id.
	let h = 0;
	for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
	return `KA-${id.split('-')[0].slice(0, 3).toUpperCase()}-${String(h % 100000).padStart(5, '0')}`;
};
