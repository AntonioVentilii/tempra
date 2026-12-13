<script lang="ts">
	import Dot from '#lib/components/looks/essenziale/ui/Dot.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isLegalDraft } from '#lib/utils/legal.utils.js';
	import type { Snippet } from 'svelte';

	interface Props {
		/** The page's `data-tid`. */
		tid: string;
		title: string;
		lead: string;
		updated: string;
		/** The folded sections, and any action after them. */
		children: Snippet;
	}

	let { tid, title, lead, updated, children }: Props = $props();
</script>

<!-- Calm long-form reading on chalk: a big title, the lead in plain words, the rest folded. -->
<article class="flex flex-col gap-8 pt-6" data-tid={tid}>
	<header class="flex flex-col gap-5">
		<Headline as="h1" text={title} />
		<p class="max-w-prose text-xl">{lead}</p>
		{#if isLegalDraft()}
			<p class="text-fg-2 flex max-w-prose items-baseline gap-2.5 text-sm" data-tid="legal-draft">
				<Dot tone="warn" />
				{t({ locale: $localeStore, key: 'legal.draft' })}
			</p>
		{/if}
	</header>

	<div class="border-line flex flex-col border-t">
		{@render children()}
	</div>

	<p class="text-fg-2 text-xs">{updated}</p>
</article>
