<script lang="ts">
	// World map -> region -> pins. Everything is served from our own static files:
	// Protomaps PMTiles basemap (Delhi extract), Natural Earth countries, our compiled GeoJSON.
	import 'maplibre-gl/dist/maplibre-gl.css';
	// MapLibre 6 runs tiles in a separate worker file; let Vite emit it and tell MapLibre where it is.
	import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
	import { asset } from '$app/paths';
	import { TYPE_COLOR } from '#lib/labels.js';
	import type { Map as MLMap, GeoJSONSource, LngLatBoundsLike } from 'maplibre-gl';
	import type { FeatureCollection, Point } from 'geojson';

	let {
		visibleIds,
		heatmap = false,
		focus = null,
		onRegion,
		onEntry
	}: {
		visibleIds: string[];
		heatmap?: boolean;
		focus?: { bbox: [number, number, number, number] } | null;
		onRegion: (code: string) => void;
		onEntry: (id: string) => void;
	} = $props();

	let container: HTMLDivElement;
	let map: MLMap | undefined = $state();
	let allPoints: FeatureCollection | undefined;
	let failed = $state('');

	const abs = (p: string) => new URL(asset(p.replace(/^\//, '') as Parameters<typeof asset>[0]), location.href).href;

	function paperFlavor(base: Record<string, unknown>, dark: boolean) {
		// Archive palette on top of a Protomaps flavor: same layer logic, paper colours.
		return dark
			? { ...base, background: '#1b1914', earth: '#25221b', water: '#1d2a33', park_a: '#24291d', park_b: '#24291d', wood_a: '#232a1c', wood_b: '#232a1c', buildings: '#2e2a22', boundaries: '#6b6250' }
			: { ...base, background: '#cfd8d3', earth: '#efe7d2', water: '#bccbcb', park_a: '#dfe1c4', park_b: '#dfe1c4', wood_a: '#d9dcbc', wood_b: '#d9dcbc', buildings: '#e2d7bd', boundaries: '#9a8d6e' };
	}

	$effect(() => {
		let cancelled = false;
		(async () => {
			try {
				const [ml, pm, basemaps, points] = await Promise.all([
					import('maplibre-gl'),
					import('pmtiles'),
					import('@protomaps/basemaps'),
					fetch(abs('/data/entries.geojson')).then((r) => r.json())
				]);
				if (cancelled) return;
				ml.setWorkerUrl(maplibreWorkerUrl);
				const protocol = new pm.Protocol();
				ml.addProtocol('pmtiles', protocol.tile);

				const dark = matchMedia('(prefers-color-scheme: dark)').matches;
				const flavor = paperFlavor(basemaps.namedFlavor(dark ? 'dark' : 'light') as unknown as Record<string, unknown>, dark);
				const baseLayers = basemaps
					.layers('protomaps', flavor as never, { lang: 'en' })
					.filter((l) => l.id !== 'background')
					// The basemap is a regional extract: hide it at world zoom, where Natural Earth shapes take over.
					.map((l) => ({ ...l, minzoom: Math.max(l.minzoom ?? 0, 7) }));

				const ink = dark ? '#ece5d2' : '#1d1b16';
				const red = dark ? '#f08a7e' : '#9b1c1c';
				const typeColor: unknown[] = ['match', ['get', 'type']];
				for (const [t, c] of Object.entries(TYPE_COLOR)) typeColor.push(t, c);
				typeColor.push('#333');

				const m = new ml.Map({
					container,
					center: [78.5, 23],
					zoom: 3.2,
					minZoom: 1.5,
					maxZoom: 17,
					attributionControl: { compact: true },
					style: {
						version: 8,
						glyphs: abs('/basemap/fonts') + '/{fontstack}/{range}.pbf',
						sprite: abs('/basemap/sprites/' + (dark ? 'dark' : 'light')),
						sources: {
							protomaps: {
								type: 'vector',
								url: 'pmtiles://' + abs('/basemap/delhi.pmtiles'),
								attribution: '<a href="https://protomaps.com">Protomaps</a> © <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>'
							},
							countries: { type: 'geojson', data: abs('/geo/countries.geojson'), attribution: 'Natural Earth' },
							regions: { type: 'geojson', data: abs('/data/regions.geojson') },
							'region-points': { type: 'geojson', data: abs('/data/region-points.geojson') },
							entries: { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, cluster: true, clusterRadius: 36, clusterMaxZoom: 15 },
							heat: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }
						},
						layers: [
							{ id: 'background', type: 'background', paint: { 'background-color': flavor.background as string } },
							{ id: 'countries-fill', type: 'fill', source: 'countries', paint: { 'fill-color': flavor.earth as string } },
							...baseLayers,
							{ id: 'countries-line', type: 'line', source: 'countries', paint: { 'line-color': flavor.boundaries as string, 'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.5, 8, 1.2] } },
							{ id: 'region-fill', type: 'fill', source: 'regions', paint: { 'fill-color': red, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.35, 9, 0.06, 12, 0] } },
							{ id: 'region-line', type: 'line', source: 'regions', paint: { 'line-color': red, 'line-width': 2, 'line-dasharray': [3, 2] } },
							{
								id: 'region-dot',
								type: 'circle',
								source: 'region-points',
								maxzoom: 7,
								paint: { 'circle-color': red, 'circle-radius': 14, 'circle-stroke-color': '#f3eddc', 'circle-stroke-width': 2 }
							},
							{
								id: 'region-dot-label',
								type: 'symbol',
								source: 'region-points',
								maxzoom: 7,
								layout: { 'text-field': ['to-string', ['get', 'total']], 'text-font': ['Noto Sans Medium'], 'text-size': 13, 'text-allow-overlap': true },
								paint: { 'text-color': '#ffffff' }
							},
							{
								id: 'region-name',
								type: 'symbol',
								source: 'region-points',
								maxzoom: 7,
								layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Medium'], 'text-size': 13, 'text-offset': [0, 1.7], 'text-letter-spacing': 0.15, 'text-allow-overlap': true },
								paint: { 'text-color': ink, 'text-halo-color': dark ? '#1b1914' : '#f3eddc', 'text-halo-width': 2 }
							},
							{
								id: 'heat',
								type: 'heatmap',
								source: 'heat',
								layout: { visibility: 'none' },
								paint: {
									'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 8, 25, 14, 60],
									'heatmap-intensity': 1.2,
									'heatmap-opacity': 0.75,
									'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(155,28,28,0)', 0.3, 'rgba(201,120,40,0.5)', 0.7, 'rgba(155,28,28,0.8)', 1, 'rgba(90,10,10,0.95)']
								}
							},
							{
								id: 'clusters',
								type: 'circle',
								source: 'entries',
								minzoom: 7,
								filter: ['has', 'point_count'],
								paint: { 'circle-color': ink, 'circle-radius': ['step', ['get', 'point_count'], 14, 5, 18, 10, 22], 'circle-stroke-color': red, 'circle-stroke-width': 2 }
							},
							{
								id: 'cluster-count',
								type: 'symbol',
								source: 'entries',
								minzoom: 7,
								filter: ['has', 'point_count'],
								layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Medium'], 'text-size': 12 },
								paint: { 'text-color': dark ? '#1b1914' : '#f3eddc' }
							},
							{
								id: 'pins',
								type: 'circle',
								source: 'entries',
								minzoom: 7,
								filter: ['!', ['has', 'point_count']],
								paint: {
									'circle-color': typeColor as never,
									'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 6, 14, 9],
									'circle-stroke-color': dark ? '#1b1914' : '#f3eddc',
									'circle-stroke-width': 2
								}
							},
							{
								id: 'pin-labels',
								type: 'symbol',
								source: 'entries',
								minzoom: 11,
								filter: ['!', ['has', 'point_count']],
								layout: { 'text-field': ['get', 'title'], 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-max-width': 10 },
								paint: { 'text-color': ink, 'text-halo-color': dark ? '#1b1914' : '#f3eddc', 'text-halo-width': 2 }
							}
						]
					}
				});
				m.addControl(new ml.NavigationControl({ showCompass: false }), 'bottom-right');
				m.addControl(new ml.ScaleControl({}), 'bottom-left');

				const pointer = (layer: string) => {
					m.on('mouseenter', layer, () => (m.getCanvas().style.cursor = 'pointer'));
					m.on('mouseleave', layer, () => (m.getCanvas().style.cursor = ''));
				};
				['region-fill', 'region-dot', 'pins', 'clusters'].forEach(pointer);

				m.on('click', (ev) => {
					const hits = m.queryRenderedFeatures(ev.point, { layers: ['pins', 'clusters', 'region-dot', 'region-fill'] });
					const top = hits[0];
					if (!top) return;
					if (top.layer.id === 'pins') onEntry(top.properties.id);
					else if (top.layer.id === 'clusters') {
						(m.getSource('entries') as GeoJSONSource)
							.getClusterExpansionZoom(top.properties.cluster_id)
							.then((z) => m.easeTo({ center: (top.geometry as Point).coordinates as [number, number], zoom: z + 0.5 }));
					} else onRegion(top.properties.code);
				});

				m.on('load', () => {
					if (cancelled) return;
					allPoints = points;
					map = m;
				});
			} catch (err) {
				console.error(err);
				failed = err instanceof Error ? err.message : String(err);
			}
		})();
		return () => {
			cancelled = true;
			map?.remove();
		};
	});

	// Filtered pins. Clustering happens in the source, so filter the data rather than the layer.
	$effect(() => {
		if (!map || !allPoints) return;
		const keep = new Set(visibleIds);
		const fc = { type: 'FeatureCollection' as const, features: allPoints.features.filter((f) => keep.has(f.properties?.id)) };
		(map.getSource('entries') as GeoJSONSource).setData(fc);
		(map.getSource('heat') as GeoJSONSource).setData(fc);
	});

	$effect(() => {
		if (!map) return;
		map.setLayoutProperty('heat', 'visibility', heatmap ? 'visible' : 'none');
	});

	$effect(() => {
		if (!map || !focus) return;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		map.fitBounds(focus.bbox as LngLatBoundsLike, { padding: 40, duration: reduce ? 0 : 1600 });
	});
</script>

<div class="map" bind:this={container} role="region" aria-label="Map of documented beliefs. The same entries are listed in the panel as links."></div>
{#if failed}
	<p class="map-error" role="alert">The map could not load ({failed}). Every entry is still listed in the panel.</p>
{/if}

<style>
	.map {
		position: absolute;
		inset: 0;
	}
	.map-error {
		position: absolute;
		top: 1rem;
		left: 50%;
		transform: translateX(-50%);
		background: var(--paper);
		border: 2px solid var(--stamp-red);
		padding: 0.5rem 1rem;
		z-index: 3;
	}
	:global(.maplibregl-ctrl-attrib) {
		font-family: var(--sans);
	}
</style>
