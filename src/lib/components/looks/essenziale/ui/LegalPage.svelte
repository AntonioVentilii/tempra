<script lang="ts">
	import Dot from '#lib/components/looks/essenziale/ui/Dot.svelte';
	import Fold from '#lib/components/looks/essenziale/ui/Fold.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { legalPage, type LegalPageId } from '#lib/utils/legal.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import type { Snippet } from 'svelte';

	interface Props {
		page: LegalPageId;
		/** An action after the sections. */
		children?: Snippet;
	}

	let { page, children }: Props = $props();

	const copy = $derived(legalPage({ page, locale: $localeStore }));
</script>

<!-- Long reading stays calm: the lead says it all, every section waits folded until asked. -->
<article class="flex flex-col gap-8 pt-6" data-tid={page}>
	<header class="flex flex-col gap-5">
		<Headline as="h1" text={copy.title} />
		<p class="max-w-prose text-xl">{copy.lead}</p>
		{#if nonNullish(copy.draft)}
			<p class="text-fg-2 flex max-w-prose items-baseline gap-2.5 text-sm" data-tid="legal-draft">
				<Dot tone="warn" />
				{copy.draft}
			</p>
		{/if}
	</header>

	<div class="border-line flex flex-col border-t">
		{#each copy.sections as section, i (i)}
			<Fold id={section.id} open={section.open} title={section.title}>
				{#if nonNullish(section.text)}
					<p class="whitespace-pre-line">{section.text}</p>
				{/if}
				{#if nonNullish(section.items)}
					<ul class="flex list-disc flex-col gap-2 pl-5">
						{#each section.items as item, j (j)}
							<li>{item}</li>
						{/each}
					</ul>
				{/if}
			</Fold>
		{/each}
		{@render children?.()}
	</div>

	<p class="text-fg-2 text-xs">{copy.updated}</p>
</article>
