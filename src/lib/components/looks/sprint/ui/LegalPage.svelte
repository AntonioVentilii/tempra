<script lang="ts">
	import '#lib/components/looks/sprint/ui/slant.css';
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

<!-- The rules of the meet: the title in volt, then each section a numbered heat, folded until asked. -->
<article class="flex flex-col gap-6 pt-2" data-tid={page}>
	<header class="flex flex-col gap-4">
		<h1 class="text-accent text-6xl">{copy.title}</h1>
		<p class="max-w-prose text-lg font-semibold">{copy.lead}</p>
		{#if nonNullish(copy.draft)}
			<p
				class="bg-bg-2 border-warn text-warn max-w-prose border-l-4 px-3 py-2 text-sm font-semibold"
				data-tid="legal-draft"
			>
				{copy.draft}
			</p>
		{/if}
	</header>

	<div class="border-line flex flex-col border-t-2">
		{#each copy.sections as section, i (i)}
			<details id={section.id} open={section.open} class="group border-line scroll-mt-4 border-b-2">
				<summary
					class="flex cursor-pointer list-none items-center gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden"
				>
					<span
						class="heading tnum bg-bg-3 group-open:bg-accent group-open:text-on-accent text-fg-2 slant grid size-10 shrink-0 place-items-center text-xl"
						aria-hidden="true"
					>
						<span>{String(i + 1).padStart(2, '0')}</span>
					</span>
					{section.title}
				</summary>
				<div class="text-fg-2 flex max-w-prose flex-col gap-3 pb-5 pl-14">
					{#if nonNullish(section.text)}
						<p class="whitespace-pre-line">{section.text}</p>
					{/if}
					{#if nonNullish(section.items)}
						<ul class="marker:text-accent flex list-disc flex-col gap-2 pl-5">
							{#each section.items as item, j (j)}
								<li>{item}</li>
							{/each}
						</ul>
					{/if}
				</div>
			</details>
		{/each}
	</div>

	{@render children?.()}

	<p class="text-fg-2 text-xs">{copy.updated}</p>
</article>
