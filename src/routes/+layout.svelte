<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const isMap = $derived(page.route.id === '/');
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="description" content="KahzmAtlas: an open, map-based research encyclopedia of folklore, legends and paranormal claims, with every claim sourced and graded." />
</svelte:head>

<a class="skip-link" href="#main">Skip to content</a>

<header class="site-header">
	<a class="brand" href={resolve('/')}>
		<span class="mono">KAHZM<span class="brand-accent">ATLAS</span></span>
		<span class="file-label">Research archive of belief · Open data</span>
	</a>
	<nav aria-label="Main">
		<a href={resolve('/')} aria-current={isMap ? 'page' : undefined}>Map</a>
		<a href={resolve('/region/[code]', { code: 'IN-DL' })} aria-current={page.params.code === 'IN-DL' ? 'page' : undefined}>Delhi</a>
		<a href={resolve('/about')} aria-current={page.route.id === '/about' ? 'page' : undefined}>Method &amp; licences</a>
	</nav>
</header>

<main id="main" class:full={isMap}>
	{@render children()}
</main>

{#if !isMap}
	<footer class="site-footer">
		<p>
			Text <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · Code
			<a href="https://www.gnu.org/licenses/agpl-3.0.html">AGPL-3.0</a> · Map data © OpenStreetMap contributors
			(ODbL), Natural Earth (public domain). Entries describe beliefs; they do not assert them.
		</p>
	</footer>
{/if}

<style>
	.site-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.5rem 1.5rem;
		padding: 0.6rem 1.2rem;
		border-bottom: 2px solid var(--ink);
		background: var(--paper);
		position: relative;
		z-index: 5;
	}
	.brand {
		display: flex;
		flex-direction: column;
		text-decoration: none;
		color: var(--ink);
	}
	.brand .mono {
		font-size: 1.35rem;
		letter-spacing: 0.15em;
	}
	.brand-accent {
		color: var(--stamp-red);
	}
	nav {
		display: flex;
		gap: 1.2rem;
		font-family: var(--mono);
		font-size: 0.9rem;
	}
	nav a {
		color: var(--ink);
		text-decoration: none;
		border-bottom: 2px solid transparent;
	}
	nav a:hover,
	nav a[aria-current='page'] {
		border-bottom-color: var(--stamp-red);
	}
	main {
		max-width: 62rem;
		margin: 0 auto;
		padding: 1.2rem;
	}
	main.full {
		max-width: none;
		padding: 0;
	}
	.site-footer {
		max-width: 62rem;
		margin: 3rem auto 0;
		padding: 1rem 1.2rem 2rem;
		border-top: 1px solid var(--rule);
		font-size: 0.85rem;
		color: var(--ink-2);
	}
</style>
