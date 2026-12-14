<script lang="ts">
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

<!-- The rules, without the game: calm cards, each folded until asked, a volt key to open it. -->
<article class="flex flex-col gap-6 pt-2" data-tid={page}>
	<header class="flex flex-col gap-4">
		<h1 class="text-accent text-6xl">{copy.title}</h1>
		<p class="max-w-prose text-lg font-semibold">{copy.lead}</p>
		{#if nonNullish(copy.draft)}
			<p
				class="bg-bg-2 border-warn text-warn max-w-prose rounded-xl border-l-4 px-3 py-2 text-sm font-semibold"
				data-tid="legal-draft"
			>
				{copy.draft}
			</p>
		{/if}
	</header>

	<div class="flex flex-col gap-2">
		{#each copy.sections as section, i (i)}
			<details id={section.id} open={section.open} class="group bg-bg-2 scroll-mt-4 rounded-2xl">
				<summary
					class="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-lg font-semibold [&::-webkit-details-marker]:hidden"
				>
					{section.title}
					<span
						class="bg-bg-3 group-open:bg-accent group-open:text-on-accent grid size-9 shrink-0 place-items-center rounded-xl"
						aria-hidden="true"
					>
						<!-- The plus turns into a cross: the key stays square, only the sign moves. -->
						<svg
							viewBox="0 0 24 24"
							class="size-4 transition-transform group-open:rotate-45"
							stroke="currentColor"
							stroke-width="3.5"
							stroke-linecap="round"
						>
							<path d="M12 4v16M4 12h16" />
						</svg>
					</span>
				</summary>
				<div class="text-fg-2 flex max-w-prose flex-col gap-3 px-4 pb-5">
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
