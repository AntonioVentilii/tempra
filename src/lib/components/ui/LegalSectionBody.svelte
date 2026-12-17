<script lang="ts">
	import type { LegalSection } from '#lib/utils/legal.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		section: LegalSection;
		/** The list's own touch (its markers). */
		listClass?: ClassValue;
	}

	let { section, listClass }: Props = $props();
</script>

<!-- What a legal section says, in every look: its text, then its points. The look draws the fold around it. -->
{#if nonNullish(section.text)}
	<p class="whitespace-pre-line">{section.text}</p>
{/if}
{#if nonNullish(section.items)}
	<ul class={['flex list-disc flex-col gap-2 pl-5', listClass]}>
		{#each section.items as item, j (j)}
			<li>{item}</li>
		{/each}
	</ul>
{/if}
