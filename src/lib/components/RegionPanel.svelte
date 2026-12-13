<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import GradeStamp from './GradeStamp.svelte';
	import { STATUS_LABEL, TYPE_COLOR, TYPE_LABEL, TYPE_PLURAL } from '#lib/labels.js';
	import type { EntryCard, EntryType, Region } from '#lib/types.js';

	type Summary = {
		region: Omit<Region, never>;
		cards: EntryCard[];
		traditions: { id: string; name: string; n: number }[];
		living: number;
		historical: number;
		timeline: { year?: number; date?: string; circa?: boolean; label: string; entry_id: string; entry_title: string }[];
	};

	let {
		summary,
		visibleIds = null,
		highlight = null,
		headingLevel = 2
	}: { summary: Summary; visibleIds?: Set<string> | null; highlight?: string | null; headingLevel?: 1 | 2 } = $props();

	const localNames = $derived((summary.region.aliases ?? []).filter((a) => a.lang !== 'en'));
	const shown = $derived(summary.cards.filter((c) => !visibleIds || visibleIds.has(c.id)));
	const types = $derived(
		(Object.keys(TYPE_LABEL) as EntryType[]).filter((t) => summary.region.counts[t] > 0)
	);
	const top = $derived(shown.filter((c) => c.type === 'being' || c.type === 'legend'));
</script>

<section class="region" aria-labelledby="region-title">
	<p class="file-label">Region file · {summary.region.code}</p>
	<svelte:element this={'h' + headingLevel} id="region-title">{summary.region.name}</svelte:element>
	{#if localNames.length}
		<p class="aliases">
			{#each localNames as a, i (a.name)}<span lang={a.lang}>{a.name}</span>{#if i < localNames.length - 1}<span aria-hidden="true">{' · '}</span>{/if}{/each}
		</p>
	{/if}
	{#if summary.region.intro}<p>{summary.region.intro}</p>{/if}

	<dl class="counts">
		{#each types as t (t)}
			<div><dt><span class="dot" style:background={TYPE_COLOR[t]}></span>{TYPE_PLURAL[t]}</dt><dd>{summary.region.counts[t]}</dd></div>
		{/each}
	</dl>

	<p class="belief-split">
		<strong>{summary.living}</strong> still believed today · <strong>{summary.historical}</strong> historical only ·
		<strong>{summary.cards.length - summary.living - summary.historical}</strong> other (modern, hoax, real event)
	</p>

	{#if summary.traditions.length}
		<h3>Dominant traditions</h3>
		<ul class="traditions">
			{#each summary.traditions as t (t.id)}<li>{t.name} <span class="muted">({t.n})</span></li>{/each}
		</ul>
	{/if}

	{#if top.length}
		<h3>Beings and legends</h3>
		<ul class="cards">
			{#each top as c (c.id)}{@render card(c)}{/each}
		</ul>
	{/if}

	<h3>All entries {#if visibleIds}<span class="muted">({shown.length} of {summary.cards.length} match the filters)</span>{/if}</h3>
	{#if shown.length}
		<ul class="cards">
			{#each shown as c (c.id)}{@render card(c)}{/each}
		</ul>
	{:else}
		<p class="muted">No entries match the current filters.</p>
	{/if}

	{#if summary.timeline.length}
		<h3>Documented timeline</h3>
		<ol class="timeline">
			{#each summary.timeline as t, i (i)}
				<li>
					<span class="year mono">{t.circa ? 'c. ' : ''}{t.date ?? t.year}</span>
					<span>{t.label} · <a href={resolve('/entry/[id]', { id: t.entry_id })}>{t.entry_title}</a></span>
				</li>
			{/each}
		</ol>
	{/if}

	<p class="sources muted">
		Boundary: {summary.region.boundary.source} ({summary.region.boundary.license}).
		{#if summary.region.basemap}Basemap: {summary.region.basemap.source} ({summary.region.basemap.license}).{/if}
	</p>
</section>

{#snippet card(c: EntryCard)}
	<li class="card" class:highlight={highlight === c.id}>
		{#if c.image}
			<img class="thumb" src={asset(`img/${c.image}` as Parameters<typeof asset>[0])} alt="" loading="lazy" />
		{/if}
		<div class="card-head">
			<span class="type mono" style:color={TYPE_COLOR[c.type]}>{TYPE_LABEL[c.type]}</span>
			<GradeStamp grade={c.grade} />
		</div>
		<a class="title" href={resolve('/entry/[id]', { id: c.id })}>{c.title}</a>
		<span class="status">{STATUS_LABEL[c.status]}{#if c.review.status !== 'reviewed'}{' · '}<em>awaiting review</em>{/if}</span>
		{#if c.summary}<p>{c.summary}</p>{/if}
	</li>
{/snippet}

<style>
	.aliases {
		margin-top: -0.4rem;
		color: var(--ink-2);
	}
	.counts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
		gap: 0.4rem;
		margin: 1rem 0;
	}
	.counts div {
		border: 1px solid var(--rule);
		padding: 0.3rem 0.5rem;
		background: var(--paper-2);
	}
	.counts dt {
		font-family: var(--mono);
		font-size: 0.8rem;
		text-transform: uppercase;
	}
	.counts dd {
		margin: 0;
		font-family: var(--mono);
		font-size: 1.4rem;
		font-weight: 700;
	}
	.dot {
		display: inline-block;
		width: 0.65rem;
		height: 0.65rem;
		border-radius: 50%;
		margin-right: 0.35rem;
	}
	.belief-split {
		font-size: 0.95rem;
	}
	.traditions {
		padding-left: 1.1rem;
		margin: 0;
	}
	.cards {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.6rem;
	}
	.card {
		border: 1px solid var(--rule);
		border-left: 4px solid var(--rule);
		background: var(--paper);
		padding: 0.5rem 0.7rem;
	}
	.card.highlight {
		border-left-color: var(--stamp-red);
		box-shadow: var(--shadow);
	}
	.thumb {
		display: block;
		width: 100%;
		height: 8rem;
		object-fit: cover;
		margin-bottom: 0.4rem;
		border: 1px solid var(--rule);
	}
	.card-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.type {
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.1em;
	}
	.title {
		font-family: var(--mono);
		font-weight: 700;
		font-size: 1.05rem;
		display: block;
	}
	.status {
		font-size: 0.8rem;
		color: var(--ink-2);
	}
	.card p {
		margin: 0.3rem 0 0;
		font-size: 0.92rem;
	}
	.timeline {
		list-style: none;
		padding: 0;
		border-left: 2px solid var(--rule);
		margin-left: 0.4rem;
	}
	.timeline li {
		display: grid;
		grid-template-columns: 6.5rem 1fr;
		gap: 0.5rem;
		padding: 0.2rem 0 0.2rem 0.8rem;
		font-size: 0.92rem;
	}
	.year {
		font-weight: 700;
	}
	.sources {
		font-size: 0.8rem;
		margin-top: 1.5rem;
	}
</style>
