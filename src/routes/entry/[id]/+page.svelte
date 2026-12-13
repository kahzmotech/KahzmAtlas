<script lang="ts">
	import { resolve, asset } from '$app/paths';
	import GradeStamp from '#lib/components/GradeStamp.svelte';
	import Redact from '#lib/components/Redact.svelte';
	import { bibliography, entryCitations, shortCite, sourceBibtex } from '#lib/cite.js';
	import { REPO_BRANCH, REPO_URL } from '#lib/config.js';
	import { GRADE_LABEL, PRESCRIPTION_LABEL, STATUS_LABEL, TYPE_LABEL, fileNo } from '#lib/labels.js';
	import type { Claim, Grade } from '#lib/types.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const e = $derived(data.entry);
	const srcById = $derived(Object.fromEntries(data.sources.map((s) => [s.id, s])));

	const TABS = [
		['summary', 'Summary'],
		['description', 'Description'],
		['practice', "Traditional dos & don'ts"],
		['religion', 'Religion & culture'],
		['history', 'History & timeline'],
		['evidence', 'Evidence & debunking'],
		['related', 'Related'],
		['sources', 'Sources'],
		['revisions', 'Revision history']
	] as const;
	type Tab = (typeof TABS)[number][0];

	const TAB_OF: Record<string, Tab> = {
		appearance: 'description', behavior: 'description', origin: 'description', belief: 'description',
		practice: 'description', location: 'description', name: 'description',
		religion: 'religion', history: 'history', evidence: 'evidence', debunking: 'evidence'
	};
	const claimsIn = (tab: Tab) => e.claims.filter((c) => TAB_OF[c.category] === tab);

	let active: Tab = $state('summary');
	let mounted = $state(false);
	let accessed = $state('');
	let here = $state('');

	$effect(() => {
		mounted = true;
		here = location.href.split('#')[0];
		accessed = new Date().toISOString().slice(0, 10);
		const openFromHash = () => {
			const id = decodeURIComponent(location.hash.slice(1));
			if (!id) return;
			const claim = e.claims.find((c) => c.id === id);
			const tab = claim ? TAB_OF[claim.category] : (TABS.find(([t]) => t === id)?.[0] ?? null);
			if (tab) {
				active = tab;
				queueMicrotask(() => document.getElementById(id)?.scrollIntoView({ block: 'center' }));
			}
		};
		openFromHash();
		addEventListener('hashchange', openFromHash);
		return () => removeEventListener('hashchange', openFromHash);
	});

	function onTabKey(ev: KeyboardEvent, i: number) {
		const n = TABS.length;
		const next = ev.key === 'ArrowRight' ? (i + 1) % n : ev.key === 'ArrowLeft' ? (i - 1 + n) % n : ev.key === 'Home' ? 0 : ev.key === 'End' ? n - 1 : -1;
		if (next < 0) return;
		ev.preventDefault();
		active = TABS[next][0];
		document.getElementById(`tab-${active}`)?.focus();
	}

	const cites = $derived(here ? entryCitations(e, here, accessed) : null);
	let citeStyle: 'apa' | 'chicago' | 'bibtex' = $state('apa');
	let copied = $state(false);
	async function copyCite() {
		if (!cites) return;
		await navigator.clipboard.writeText(cites[citeStyle]);
		copied = true;
		setTimeout(() => (copied = false), 1500);
	}

	// Body links in Markdown are written root-relative (/entry/...); make them respect the base path.
	const bodyHtml = $derived(e.body_html.replaceAll('href="/', `href="${resolve('/')}`));
	const gradeCounts = $derived(
		(['A', 'B', 'C', 'D', 'E', 'U'] as Grade[]).map((g) => [g, e.claims.filter((c) => c.grade === g).length] as const).filter(([, n]) => n)
	);
	const jsonUrl = $derived(asset(`api/v1/entries/${e.id}.json` as Parameters<typeof asset>[0]));
</script>

<svelte:head>
	<title>{e.title} · KahzmAtlas</title>
	{#if e.summary}<meta name="description" content={e.summary} />{/if}
</svelte:head>

<article class="dossier paper">
	<header class="file-head">
		<div class="file-meta">
			<p class="file-label">File no. {fileNo(e.id)} · {TYPE_LABEL[e.type]}</p>
			<h1>{e.title}</h1>
			{#if e.aliases?.length}
				<p class="aliases">
					Also: {#each e.aliases as a, i (a.name + a.lang)}<span lang={a.lang}>{a.name}</span>{#if a.note}{' '}<span class="muted">({a.note})</span>{/if}{#if i < e.aliases.length - 1}{'; '}{/if}{/each}
				</p>
			{/if}
		</div>
		<div class="stamps">
			<GradeStamp grade={e.grade} size="lg" showLabel />
			{#if e.review.status !== 'reviewed'}<span class="stamp draft">Draft · not yet reviewed</span>{/if}
		</div>
	</header>

	{#each e.media?.slice(0, 1) ?? [] as m (m.file)}
		<figure class="photo">
			<img src={asset(`img/${m.file}` as Parameters<typeof asset>[0])} alt={m.caption ?? e.title} />
			<figcaption>
				{m.caption}
				<span class="muted">
					{'Image: '}{m.credit}{' · '}{#if m.license_url}<a href={m.license_url}>{m.license}</a>{:else}{m.license}{/if}{#if m.source_url}{' · '}<a href={m.source_url}>Wikimedia Commons</a>{/if}{' (resized)'}
				</span>
			</figcaption>
		</figure>
	{/each}

	<div class="tablist" role="tablist" aria-label="Dossier sections">
		{#each TABS as [id, label], i (id)}
			<button
				role="tab"
				id="tab-{id}"
				class="tab"
				aria-selected={active === id}
				aria-controls="panel-{id}"
				tabindex={active === id ? 0 : -1}
				onclick={() => (active = id)}
				onkeydown={(ev) => onTabKey(ev, i)}>{label}</button
			>
		{/each}
	</div>

	<!-- Without JavaScript every panel is shown in order; with it, one at a time. -->
	<div role="tabpanel" id="panel-summary" aria-labelledby="tab-summary" hidden={mounted && active !== 'summary'}>
		<h2 class:visually-hidden={mounted}>Summary</h2>
		<table class="file-table">
			<tbody>
				{#if e.classification}<tr><th scope="row">Classification</th><td>{e.classification}</td></tr>{/if}
				<tr><th scope="row">Region</th><td>{#each e.regions as r, i (r.geo)}<a href={resolve('/region/[code]', { code: r.geo })}>{data.regionNames[r.geo] ?? r.geo}</a> <span class="muted">({r.precision})</span>{#if i < e.regions.length - 1}{', '}{/if}{/each}</td></tr>
				{#if data.traditions.length}<tr><th scope="row">Tradition</th><td>{data.traditions.map((t) => t.name).join('; ')}</td></tr>{/if}
				<tr><th scope="row">Status</th><td>{STATUS_LABEL[e.status]}</td></tr>
				{#if e.first_attested}<tr><th scope="row">First attested</th><td>{e.first_attested.year ?? 'Unknown'}{#if e.first_attested.note}{' · '}{e.first_attested.note}{/if}</td></tr>{/if}
				{#if e.threat_level && e.threat_level !== 'not_applicable'}<tr><th scope="row">Disposition</th><td>{e.threat_level} <span class="muted">(as described in tradition)</span></td></tr>{/if}
				<tr><th scope="row">Overall grade</th><td>{e.grade} · {GRADE_LABEL[e.grade]} <span class="muted">(median of A-D claims: {gradeCounts.map(([g, n]) => `${n}×${g}`).join(', ')})</span></td></tr>
				{#if e.wikidata}<tr><th scope="row">Wikidata</th><td><a href="https://www.wikidata.org/wiki/{e.wikidata}">{e.wikidata}</a></td></tr>{/if}
			</tbody>
		</table>
		{#if e.summary}<p class="lede">{e.summary}</p>{/if}
		<div class="body">{@html bodyHtml}</div>
	</div>

	<div role="tabpanel" id="panel-description" aria-labelledby="tab-description" hidden={mounted && active !== 'description'}>
		<h2 class:visually-hidden={mounted}>Description</h2>
		{@render claimList(claimsIn('description'), 'No descriptive claims recorded yet.')}
	</div>

	<div role="tabpanel" id="panel-practice" aria-labelledby="tab-practice" hidden={mounted && active !== 'practice'}>
		<h2 class:visually-hidden={mounted}>Traditional dos, don'ts and precautions</h2>
		<p class="notice">
			Recorded as <strong>traditional practice, attributed to its source</strong>. Nothing here is advice, and KahzmAtlas never
			records practices that could physically harm a reader.
		</p>
		{#if e.prescriptions?.length}
			<ul class="claims">
				{#each e.prescriptions as p, i (i)}
					<li class="claim">
						<span class="stamp kind">{PRESCRIPTION_LABEL[p.kind] ?? p.kind}</span>
						<p>{p.text} {@render refs(p.sources, p.locator)}</p>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted">No traditional prescriptions recorded.</p>
		{/if}
	</div>

	<div role="tabpanel" id="panel-religion" aria-labelledby="tab-religion" hidden={mounted && active !== 'religion'}>
		<h2 class:visually-hidden={mounted}>Religion and culture</h2>
		{#each data.traditions as t (t.id)}
			<h3>{t.name}</h3>
			{#if t.description}<p>{t.description}</p>{/if}
		{:else}
			<p class="muted">No tradition linked yet.</p>
		{/each}
		{@render claimList(claimsIn('religion'), '')}
	</div>

	<div role="tabpanel" id="panel-history" aria-labelledby="tab-history" hidden={mounted && active !== 'history'}>
		<h2 class:visually-hidden={mounted}>History and timeline</h2>
		{#if e.timeline?.length}
			<ol class="timeline">
				{#each e.timeline as t, i (i)}
					<li><span class="mono year">{t.circa ? 'c. ' : ''}{t.date ?? t.year}</span><span>{t.label} {@render refs(t.sources)}</span></li>
				{/each}
			</ol>
		{/if}
		{@render claimList(claimsIn('history'), 'No historical claims recorded yet.')}
	</div>

	<div role="tabpanel" id="panel-evidence" aria-labelledby="tab-evidence" hidden={mounted && active !== 'evidence'}>
		<h2 class:visually-hidden={mounted}>Evidence and debunking</h2>
		{@render claimList(claimsIn('evidence'), 'No evidence or debunking claims recorded yet.')}
		{#if e.claims.some((c) => c.grade === 'E' && TAB_OF[c.category] !== 'evidence')}
			<h3>Claims graded E elsewhere in this file</h3>
			<ul>
				{#each e.claims.filter((c) => c.grade === 'E' && TAB_OF[c.category] !== 'evidence') as c (c.id)}<li><a href="#{c.id}">{c.text}</a></li>{/each}
			</ul>
		{/if}
	</div>

	<div role="tabpanel" id="panel-related" aria-labelledby="tab-related" hidden={mounted && active !== 'related'}>
		<h2 class:visually-hidden={mounted}>Related</h2>
		{#if data.related.length}
			<h3>Linked files</h3>
			<ul>
				{#each data.related as r (r.id)}<li><a href={resolve('/entry/[id]', { id: r.id })}>{r.title}</a> <span class="muted">· {TYPE_LABEL[r.type]}</span></li>{/each}
			</ul>
		{/if}
		{#if data.similar.length}
			<h3>Shares a tradition or motif</h3>
			<ul>
				{#each data.similar as s (s.card.id)}<li><a href={resolve('/entry/[id]', { id: s.card.id })}>{s.card.title}</a> <span class="muted">· {s.shared.join(', ')}</span></li>{/each}
			</ul>
		{/if}
		{#if !data.related.length && !data.similar.length}<p class="muted">No related files yet.</p>{/if}
		<p class="muted small">The network graph view (Cytoscape.js) arrives once there are enough cross-cultural links to draw.</p>
	</div>

	<div role="tabpanel" id="panel-sources" aria-labelledby="tab-sources" hidden={mounted && active !== 'sources'}>
		<h2 class:visually-hidden={mounted}>Sources</h2>
		<ol class="bib">
			{#each data.sources as s (s.id)}
				{@const b = bibliography(s)}
				<li id="src-{s.id}">
					<p>
						{b.text}
						{#if b.href}<a href={b.href} rel="external noopener">{b.href.replace(/^https?:\/\//, '').slice(0, 60)}</a>{/if}
						{#if s.archive_url}{' · '}<a href={s.archive_url}>archived copy</a>{/if}
					</p>
					<p class="small muted">
						Source reliability {s.reliability} · {s.kind}{#if s.public_domain}{' · public domain'}{/if}{#if s.license}{' · '}{s.license}{/if}{#if s.verified}{' · record checked: '}{s.verified.how}{/if}
					</p>
					{#if s.notes}<p class="small">{s.notes}</p>{/if}
					<details class="small"><summary>BibTeX</summary><pre>{sourceBibtex(s)}</pre></details>
				</li>
			{/each}
		</ol>

		{#if e.media?.length}
			<h3>Images</h3>
			<ul>{#each e.media as m (m.file)}<li><a href={m.source_url}>{m.caption ?? m.file}</a>{' · '}{m.license}{' · '}{m.credit}</li>{/each}</ul>
		{:else}
			<p class="small muted">No images yet. Images are only added with a stored open licence (Wikimedia Commons or public domain).</p>
		{/if}

		<h3>Cite this file</h3>
		<div class="cite-tabs" role="group" aria-label="Citation style">
			{#each [['apa', 'APA'], ['chicago', 'Chicago'], ['bibtex', 'BibTeX']] as const as [k, l] (k)}
				<button class="btn" aria-pressed={citeStyle === k} onclick={() => (citeStyle = k)}>{l}</button>
			{/each}
			<button class="btn" onclick={copyCite} disabled={!cites}>{copied ? 'Copied' : 'Copy'}</button>
		</div>
		<pre aria-live="polite">{cites ? cites[citeStyle] : 'Enable JavaScript to generate a citation with this page’s address.'}</pre>
		<p class="small">Data: <a href={jsonUrl}>this file as JSON</a> · <a href={asset('api/v1/entries.csv')}>all claims as CSV</a></p>
	</div>

	<div role="tabpanel" id="panel-revisions" aria-labelledby="tab-revisions" hidden={mounted && active !== 'revisions'}>
		<h2 class:visually-hidden={mounted}>Revision history</h2>
		<table class="file-table">
			<tbody>
				<tr><th scope="row">Review status</th><td>{e.review.status}{#if e.review.by}{' · by '}{e.review.by}{/if}{#if e.review.date}{' · '}{e.review.date}{/if}</td></tr>
				{#if e.review.notes}<tr><th scope="row">Editor notes</th><td>{e.review.notes}</td></tr>{/if}
				<tr><th scope="row">Source file</th><td><code>{e.file}</code></td></tr>
				<tr><th scope="row">Site built</th><td>{data.builtAt.slice(0, 10)}</td></tr>
			</tbody>
		</table>
		{#if REPO_URL}
			<p><a href="{REPO_URL}/commits/{REPO_BRANCH}/{e.file}">Full change history</a> · <a href="{REPO_URL}/edit/{REPO_BRANCH}/{e.file}">Propose an edit</a></p>
		{:else}
			<p class="muted">Commit history will link here once the repository is published.</p>
		{/if}
		{#if e.claims.some((c) => c.verify)}
			<h3>Open questions for the reviewing editor</h3>
			<ul class="verify-list">
				{#each e.claims.filter((c) => c.verify) as c (c.id)}
					<li><a href="#{c.id}">{c.id}</a>: <Redact text={c.verify!} /></li>
				{/each}
			</ul>
		{/if}
	</div>
</article>

{#snippet refs(ids: string[], locator?: string)}
	{#if ids.length}<span class="refs"
			>[{#each ids as id, i (id)}<a href="#src-{id}" onclick={() => (active = 'sources')}>{srcById[id] ? shortCite(srcById[id]) : id}</a
				>{#if i < ids.length - 1}{'; '}{/if}{/each}{#if locator}{', '}{locator}{/if}]</span
		>{/if}
{/snippet}

{#snippet claimList(claims: Claim[], empty: string)}
	{#if claims.length}
		<ul class="claims">
			{#each claims as c (c.id)}
				<li class="claim" id={c.id}>
					<GradeStamp grade={c.grade} />
					<p>
						{c.text}
						{@render refs(c.sources, c.locator)}
						<a class="permalink" href="#{c.id}" aria-label="Permalink to this claim">¶</a>
					</p>
					{#if c.verify}<p class="verify"><span class="stamp">Verify</span> <Redact text={c.verify!} /></p>{/if}
				</li>
			{/each}
		</ul>
	{:else if empty}
		<p class="muted">{empty}</p>
	{/if}
{/snippet}

<style>
	.dossier {
		padding: 1.5rem clamp(1rem, 4vw, 2.5rem) 2rem;
		position: relative;
	}
	.file-head {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		border-bottom: 2px solid var(--ink);
		padding-bottom: 0.8rem;
	}
	.aliases {
		margin: 0;
		color: var(--ink-2);
	}
	.stamps {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.6rem;
	}
	.draft {
		font-size: 0.8rem;
		transform: rotate(3deg);
	}
	.photo {
		margin: 1rem auto;
		text-align: center;
	}
	.photo img {
		max-width: 100%;
		max-height: 26rem;
		border: 6px solid #fff;
		box-shadow: var(--shadow);
	}
	.photo figcaption {
		font-size: 0.85rem;
		margin-top: 0.3rem;
	}
	.photo figcaption span {
		display: block;
		font-size: 0.78rem;
	}
	.tablist {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin: 1rem 0;
		border-bottom: 1px solid var(--rule);
	}
	.tab {
		font-family: var(--mono);
		font-size: 0.82rem;
		background: var(--paper-2);
		border: 1px solid var(--rule);
		border-bottom: none;
		border-radius: 3px 3px 0 0;
		padding: 0.35rem 0.7rem;
		cursor: pointer;
		margin-bottom: -1px;
	}
	.tab[aria-selected='true'] {
		background: var(--paper);
		border-color: var(--ink);
		font-weight: 700;
		position: relative;
	}
	div[role='tabpanel'] {
		padding-top: 0.3rem;
	}
	.file-table th {
		width: 11rem;
		font-size: 0.78rem;
	}
	.lede {
		font-size: 1.1rem;
		font-style: italic;
		margin-top: 1.2rem;
	}
	.claims {
		list-style: none;
		padding: 0;
	}
	.claim {
		display: grid;
		grid-template-columns: 2.6rem 1fr;
		align-items: start;
		gap: 0.2rem 0.6rem;
		padding: 0.6rem 0;
		border-bottom: 1px dashed var(--rule);
	}
	.claim:target {
		background: color-mix(in srgb, var(--stamp-red) 8%, transparent);
	}
	.claim p {
		margin: 0;
	}
	.claim .verify {
		grid-column: 2;
		font-size: 0.85rem;
	}
	.verify .stamp {
		font-size: 0.65rem;
	}
	.kind {
		font-size: 0.6rem;
		color: var(--ink-2);
		transform: none;
		text-align: center;
	}
	.refs {
		font-size: 0.85rem;
		color: var(--ink-2);
	}
	.permalink {
		font-size: 0.8rem;
		text-decoration: none;
		opacity: 0.6;
	}
	.notice {
		border: 2px dashed var(--stamp-red);
		padding: 0.5rem 0.8rem;
		font-size: 0.95rem;
	}
	.timeline {
		list-style: none;
		padding: 0;
		border-left: 2px solid var(--rule);
	}
	.timeline li {
		display: grid;
		grid-template-columns: 7rem 1fr;
		padding: 0.25rem 0 0.25rem 0.8rem;
	}
	.year {
		font-weight: 700;
	}
	.bib li {
		margin-bottom: 0.9rem;
	}
	.bib p {
		margin: 0.1rem 0;
	}
	.small {
		font-size: 0.85rem;
	}
	.cite-tabs {
		display: flex;
		gap: 0.3rem;
		flex-wrap: wrap;
		margin-bottom: 0.4rem;
	}
	.verify-list li {
		margin-bottom: 0.4rem;
	}
	.body :global(p) {
		max-width: 44rem;
	}
</style>
