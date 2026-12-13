<script lang="ts">
	import AtlasMap from '#lib/components/AtlasMap.svelte';
	import RegionPanel from '#lib/components/RegionPanel.svelte';
	import { GRADE_LABEL, STATUS_LABEL, TYPE_COLOR, TYPE_LABEL } from '#lib/labels.js';
	import type { EntryType, Grade, Status } from '#lib/types.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const allTypes = $derived([...new Set(data.cards.map((c) => c.type))] as EntryType[]);
	const allStatus = $derived([...new Set(data.cards.map((c) => c.status))] as Status[]);
	const grades: Grade[] = ['A', 'B', 'C', 'D', 'E', 'U'];
	const eraYears = $derived(data.cards.map((c) => c.era).filter((y): y is number => y !== null));
	const eraMin = $derived(Math.min(...eraYears));
	const eraMax = $derived(Math.max(...eraYears));

	let types = $state(new Set<EntryType>());
	let statuses = $state(new Set<Status>());
	let gradeSet = $state(new Set<Grade>());
	let tradition = $state('');
	let eraTo: number | null = $state(null);
	let heatmap = $state(false);
	let regionCode = $state<string | null>(null);
	let highlight = $state<string | null>(null);
	let focus = $state<{ bbox: [number, number, number, number] } | null>(null);
	let panelOpen = $state(true);
	let filtersOpen = $state(true);
	$effect(() => {
		// On phones, start with filters folded so the region file is visible.
		if (matchMedia('(max-width: 640px)').matches) filtersOpen = false;
	});

	const toggle = <T,>(set: Set<T>, v: T) => {
		const next = new Set(set);
		if (next.has(v)) next.delete(v);
		else next.add(v);
		return next;
	};

	const visible = $derived(
		data.cards.filter(
			(c) =>
				(!types.size || types.has(c.type)) &&
				(!statuses.size || statuses.has(c.status)) &&
				(!gradeSet.size || gradeSet.has(c.grade)) &&
				(!tradition || (c.traditions ?? []).includes(tradition)) &&
				(eraTo === null || c.era === null || c.era <= eraTo)
		)
	);
	const visibleIds = $derived(visible.map((c) => c.id));
	const visibleSet = $derived(new Set(visibleIds));
	const filtersOn = $derived(types.size + statuses.size + gradeSet.size > 0 || !!tradition || eraTo !== null);
	const summary = $derived(regionCode ? data.regions.find((r) => r.region.code === regionCode) : null);

	function openRegion(code: string) {
		regionCode = code;
		highlight = null;
		panelOpen = true;
		const r = data.regions.find((x) => x.region.code === code);
		if (r?.region.bbox) focus = { bbox: r.region.bbox };
	}
	function openEntry(id: string) {
		const card = data.cards.find((c) => c.id === id);
		if (!card) return;
		regionCode = card.regions[0].geo;
		highlight = id;
		panelOpen = true;
		queueMicrotask(() => document.getElementById('panel')?.querySelector('.card.highlight')?.scrollIntoView({ block: 'nearest' }));
	}
	function reset() {
		types = new Set();
		statuses = new Set();
		gradeSet = new Set();
		tradition = '';
		eraTo = null;
	}
</script>

<svelte:head><title>KahzmAtlas · map of documented belief</title></svelte:head>

<div class="atlas">
	<AtlasMap {visibleIds} {heatmap} {focus} onRegion={openRegion} onEntry={openEntry} />

	<aside id="panel" class="panel paper" class:collapsed={!panelOpen} aria-label="Filters and region file">
		<button class="btn panel-toggle" aria-expanded={panelOpen} aria-controls="panel-body" onclick={() => (panelOpen = !panelOpen)}>
			{panelOpen ? 'Hide panel' : 'Show panel'}
		</button>

		<div id="panel-body" hidden={!panelOpen}>
			<details class="filters" bind:open={filtersOpen}>
				<summary class="mono">Filters {#if filtersOn}<span class="muted">({visible.length} of {data.cards.length})</span>{/if}</summary>

				<fieldset>
					<legend>Entry type</legend>
					{#each allTypes as t (t)}
						<button class="btn chip" aria-pressed={types.has(t)} onclick={() => (types = toggle(types, t))}>
							<span class="dot" style:background={TYPE_COLOR[t]}></span>{TYPE_LABEL[t]}
						</button>
					{/each}
				</fieldset>

				<fieldset>
					<legend>Status</legend>
					{#each allStatus as s (s)}
						<button class="btn chip" aria-pressed={statuses.has(s)} onclick={() => (statuses = toggle(statuses, s))}>{STATUS_LABEL[s]}</button>
					{/each}
				</fieldset>

				<fieldset>
					<legend>Overall evidence grade</legend>
					{#each grades as g (g)}
						<button class="btn chip" aria-pressed={gradeSet.has(g)} title={GRADE_LABEL[g]} onclick={() => (gradeSet = toggle(gradeSet, g))}>{g}</button>
					{/each}
				</fieldset>

				<label class="field">
					<span>Tradition</span>
					<select bind:value={tradition}>
						<option value="">All traditions</option>
						{#each data.traditions as t (t.id)}<option value={t.id}>{t.name}</option>{/each}
					</select>
				</label>

				{#if eraYears.length > 1}
					<label class="field">
						<span>Era: first recorded by <strong class="mono">{eraTo ?? 'any date'}</strong></span>
						<input
							type="range"
							min={eraMin}
							max={eraMax}
							step="1"
							value={eraTo ?? eraMax}
							oninput={(e) => (eraTo = Number(e.currentTarget.value))}
						/>
					</label>
				{/if}

				<div class="row">
					<label><input type="checkbox" bind:checked={heatmap} /> Density heatmap</label>
					{#if filtersOn}<button class="btn" onclick={reset}>Clear filters</button>{/if}
				</div>
			</details>

			{#if summary}
				<RegionPanel {summary} visibleIds={visibleSet} {highlight} />
			{:else}
				<div class="intro">
					<p class="file-label">Start here</p>
					<h1>Map of documented belief</h1>
					<p>
						Every entry is a case file: beliefs are described, never asserted, and each claim carries its own source and
						evidence grade.
					</p>
					<p>The atlas starts with one region, researched to standard before it grows.</p>
					<ul class="region-list">
						{#each data.regions as r (r.region.code)}
							<li><button class="btn" onclick={() => openRegion(r.region.code)}>Open {r.region.name} ({r.region.total} files)</button></li>
						{/each}
					</ul>
				</div>
			{/if}
		</div>
	</aside>
</div>

<style>
	.atlas {
		position: relative;
		height: calc(100vh - 4.2rem);
		min-height: 32rem;
	}
	.panel {
		position: absolute;
		top: 0.8rem;
		left: 0.8rem;
		bottom: 0.8rem;
		width: min(27rem, calc(100% - 1.6rem));
		overflow-y: auto;
		padding: 0.8rem 1rem 1rem;
		z-index: 2;
	}
	.panel.collapsed {
		bottom: auto;
		width: auto;
	}
	.panel-toggle {
		float: right;
		margin-left: 0.5rem;
	}
	.filters summary {
		cursor: pointer;
		font-weight: 700;
		text-transform: uppercase;
		margin-bottom: 0.4rem;
	}
	fieldset {
		border: none;
		padding: 0;
		margin: 0 0 0.6rem;
	}
	legend,
	.field > span {
		font-family: var(--mono);
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--ink-2);
		margin-bottom: 0.2rem;
		display: block;
	}
	.chip {
		margin: 0 0.25rem 0.3rem 0;
		font-size: 0.78rem;
		padding: 0.15rem 0.5rem;
	}
	.dot {
		display: inline-block;
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
		margin-right: 0.3rem;
		border: 1px solid var(--paper);
	}
	.field {
		display: block;
		margin-bottom: 0.6rem;
	}
	.field select,
	.field input[type='range'] {
		width: 100%;
	}
	select {
		background: var(--paper-2);
		border: 1px solid var(--rule);
		padding: 0.2rem;
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.9rem;
		border-bottom: 1px solid var(--rule);
		padding-bottom: 0.6rem;
		margin-bottom: 0.6rem;
	}
	.intro h1 {
		font-size: 1.4rem;
	}
	.region-list {
		list-style: none;
		padding: 0;
	}
	@media (max-width: 640px) {
		.atlas {
			height: auto;
			display: flex;
			flex-direction: column;
		}
		.atlas :global(.map) {
			position: relative;
			height: 55vh;
		}
		.panel {
			position: static;
			width: auto;
			margin: 0.5rem;
			overflow: visible;
		}
	}
</style>
