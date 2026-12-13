<script lang="ts">
	import { GRADE_LABEL, GRADE_MEANING } from '#lib/labels.js';
	import type { Grade } from '#lib/types.js';

	let { grade, size = 'sm', showLabel = false }: { grade: Grade; size?: 'sm' | 'lg'; showLabel?: boolean } = $props();
</script>

<span
	class="stamp grade {size}"
	style:color="var(--grade-{grade})"
	title="Grade {grade}: {GRADE_LABEL[grade]}. {GRADE_MEANING[grade]}"
>
	<span aria-hidden="true">{grade}</span><span class="visually-hidden">Evidence grade {grade}, {GRADE_LABEL[grade]}</span>{#if showLabel}<span class="label" aria-hidden="true">{' · '}{GRADE_LABEL[grade]}</span>{/if}
</span>

<style>
	.grade.sm {
		font-size: 0.75rem;
		min-width: 1.7em;
		text-align: center;
		transform: rotate(-4deg);
	}
	.grade.lg {
		font-size: 1.1rem;
		padding: 0.1em 0.6em;
	}
	.label {
		font-size: 0.85em;
	}
</style>
