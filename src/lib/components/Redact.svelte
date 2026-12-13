<script lang="ts">
	// Hover, focus or tap to reveal. Screen readers always get the text.
	let { text }: { text: string } = $props();
	let shown = $state(false);
</script>

<button type="button" class="redact" class:shown aria-pressed={shown} onclick={() => (shown = !shown)}>{text}</button>

<style>
	button.redact {
		font: inherit;
		text-align: left;
		border: none;
		display: inline;
	}
	button.redact.shown {
		background: color-mix(in srgb, var(--ink) 12%, transparent);
		color: var(--ink);
	}
</style>
