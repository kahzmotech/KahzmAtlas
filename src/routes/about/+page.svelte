<script lang="ts">
	import { asset } from '$app/paths';
	import GradeStamp from '#lib/components/GradeStamp.svelte';
	import Redact from '#lib/components/Redact.svelte';
	import { GRADE_LABEL, GRADE_MEANING, STATUS_LABEL } from '#lib/labels.js';
	import type { Grade } from '#lib/types.js';

	const grades: Grade[] = ['A', 'B', 'C', 'D', 'E', 'U'];
</script>

<svelte:head><title>Method and licences · KahzmAtlas</title></svelte:head>

<article class="paper about">
	<p class="file-label">Standing orders</p>
	<h1>Method and licences</h1>

	<p>
		KahzmAtlas is an open research encyclopedia of folklore, urban legends, supernatural beings, paranormal claims and
		secret-organization lore. It keeps three things apart: <strong>what people believe</strong>,
		<strong>what documents record</strong>, and <strong>what has been verified</strong>. Every claim is stored separately
		with its own source and grade.
	</p>

	<h2>Evidence grades</h2>
	<table>
		<thead><tr><th>Grade</th><th>Label</th><th>Meaning</th></tr></thead>
		<tbody>
			{#each grades as g (g)}
				<tr><td><GradeStamp grade={g} /></td><td>{GRADE_LABEL[g]}</td><td>{GRADE_MEANING[g]}</td></tr>
			{/each}
		</tbody>
	</table>
	<p>
		A claim can never be graded higher than its best source, and the build fails if one is. A file's overall grade is the
		median of its A–D claims.
	</p>

	<h2>Status of a file</h2>
	<ul>
		{#each Object.entries(STATUS_LABEL) as [k, v] (k)}<li><strong>{v}</strong>{k === 'real_mythologized' ? ': a real organization or event with mythologized claims around it' : ''}</li>{/each}
	</ul>

	<h2>Voice</h2>
	<p>
		Entries describe beliefs in attribution form ("In Delhi popular belief, jinn are said to…"). They never state
		supernatural claims as fact and never mock believers. Religious context is described respectfully and sourced.
		Traditional dos, don'ts and precautions are labelled as attributed practice, never as advice, and nothing is recorded
		that could physically harm a reader. Private individuals connected to cases are not named.
	</p>

	<h2>Machines draft, people review</h2>
	<p>
		Automated harvesting (Wikidata, Wikipedia, open archives) only produces drafts in a staging area. Nothing reaches the
		site until an editor has checked the sources, set the grades and approved the change. Files still awaiting review carry
		a <span class="stamp">Draft</span> stamp, and open questions for the editor are shown as hover-to-reveal
		<Redact text="redactions" />.
	</p>

	<h2>Open data</h2>
	<ul>
		<li><a href={asset('api/v1/index.json')}>Read-only API index</a> (static JSON)</li>
		<li><a href={asset('api/v1/entries.json')}>All entries</a> · <a href={asset('api/v1/entries.csv')}>all claims as CSV</a> · <a href={asset('api/v1/sources.json')}>all sources</a></li>
	</ul>

	<h2>Licences</h2>
	<ul>
		<li>Code: GNU AGPL-3.0-or-later.</li>
		<li>Original text: <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</li>
		<li>Basemap: <a href="https://protomaps.com">Protomaps</a> build of <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> data, ODbL-1.0. Map fonts: Noto Sans, SIL Open Font License. Sprites: Protomaps, BSD-3-Clause.</li>
		<li>Boundaries: <a href="https://www.naturalearthdata.com/">Natural Earth</a>, public domain (India point-of-view edition).</li>
		<li>Wikidata facts: CC0. Wikipedia text is summarised, not copied, and cited by revision (CC BY-SA).</li>
		<li>Images: only with a stored open licence, recorded per image.</li>
	</ul>
</article>

<style>
	.about {
		padding: 1.5rem clamp(1rem, 4vw, 2.5rem) 2rem;
	}
	.about p,
	.about li {
		max-width: 46rem;
	}
</style>
