import type { Entry, Source } from './types';

const yearOf = (s: Source) => (s.year ?? 'n.d.').toString();
const link = (s: Source) => (s.doi ? `https://doi.org/${s.doi}` : s.url ?? '');

/** Short in-text form: "Taneja 2017". */
export function shortCite(s: Source): string {
	const who = s.author?.[0]?.split(',')[0] ?? s.container ?? s.title;
	return `${who} ${s.year ?? 'n.d.'}`;
}

/** A full bibliography line in roughly Chicago author-date style, as plain text parts for rendering. */
export function bibliography(s: Source): { text: string; href: string } {
	const authors = s.author?.length ? s.author.join('; ') + '. ' : '';
	const title = ['article', 'news', 'encyclopedia', 'chapter'].includes(s.kind) ? `"${s.title}."` : `${s.title}.`;
	const where = [s.container, s.volume && `vol. ${s.volume}`, s.issue && `no. ${s.issue}`, s.pages && `pp. ${s.pages}`, s.publisher]
		.filter(Boolean)
		.join(', ');
	const ids = [s.isbn && `ISBN ${s.isbn}`, s.pmid && `PMID ${s.pmid}`].filter(Boolean).join('. ');
	return {
		text: `${authors}${yearOf(s)}. ${title}${where ? ' ' + where + '.' : ''}${ids ? ' ' + ids + '.' : ''}`,
		href: link(s)
	};
}

function bibtexEscape(t: string) {
	return t.replace(/[{}\\]/g, (c) => `\\${c}`);
}

export function entryCitations(e: Entry, url: string, accessed: string) {
	const year = new Date().getFullYear();
	const title = e.title;
	const key = `kahzmatlas_${e.id.replace(/-/g, '_')}`;
	return {
		apa: `KahzmAtlas contributors. (${year}). ${title}. In KahzmAtlas. Retrieved ${accessed}, from ${url}`,
		chicago: `KahzmAtlas contributors. "${title}." KahzmAtlas. Accessed ${accessed}. ${url}.`,
		bibtex: `@misc{${key},
  author       = {{KahzmAtlas contributors}},
  title        = {${bibtexEscape(title)}},
  howpublished = {KahzmAtlas},
  year         = {${year}},
  url          = {${url}},
  note         = {Accessed ${accessed}. Licensed CC BY-SA 4.0. Review status: ${e.review.status}}
}`
	};
}

export function sourceBibtex(s: Source): string {
	const type = { book: 'book', chapter: 'incollection', article: 'article', news: 'article' }[s.kind] ?? 'misc';
	const f: [string, string | undefined][] = [
		['author', s.author?.join(' and ')],
		['title', s.title],
		['journal', ['article', 'news'].includes(s.kind) ? s.container : undefined],
		['booktitle', s.kind === 'chapter' ? s.container : undefined],
		['howpublished', ['encyclopedia', 'website', 'scripture'].includes(s.kind) ? s.container : undefined],
		['publisher', s.publisher],
		['year', s.year?.toString()],
		['volume', s.volume],
		['number', s.issue],
		['pages', s.pages?.replace('-', '--')],
		['doi', s.doi],
		['isbn', s.isbn],
		['url', s.url]
	];
	const body = f
		.filter(([, v]) => v)
		.map(([k, v]) => `  ${k.padEnd(12)} = {${bibtexEscape(v!)}}`)
		.join(',\n');
	return `@${type}{${s.id.replace(/-/g, '_')},\n${body}\n}`;
}
