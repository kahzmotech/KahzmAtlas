<script lang="ts">
	import RegionPanel from '#lib/components/RegionPanel.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.region.name} · KahzmAtlas</title></svelte:head>

<RegionPanel summary={data} headingLevel={1} />
