<script lang="ts">
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import { UNDER_AVATAR } from '#lib/components/looks/spogliatoio/ui/thread.js';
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

<!-- The rules, told by Tempra: the title and what it is about first, then each section as a
     message folded until asked. -->
<article class="flex flex-col gap-3 pt-2" data-tid={page}>
	<Message from="app">
		<h1 class="text-accent text-5xl leading-none">{copy.title}</h1>
		<p class="mt-2 max-w-prose text-lg">{copy.lead}</p>
		{#if nonNullish(copy.draft)}
			<p class="text-warn mt-2 max-w-prose text-sm font-semibold" data-tid="legal-draft">
				{copy.draft}
			</p>
		{/if}
	</Message>

	{#each copy.sections as section, i (i)}
		<details
			id={section.id}
			open={section.open}
			class={['group bg-bg-2 max-w-prose scroll-mt-4 rounded-[20px_20px_20px_6px]', UNDER_AVATAR]}
		>
			<summary
				class="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden"
			>
				{section.title}
				<span
					class="text-fg-2 group-open:text-accent shrink-0 text-xl leading-none transition-transform group-open:rotate-45"
					aria-hidden="true"
				>
					+
				</span>
			</summary>
			<div class="text-fg-2 flex flex-col gap-3 px-4 pb-4">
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

	{@render children?.()}

	<p class="text-fg-2 text-xs">{copy.updated}</p>
</article>
