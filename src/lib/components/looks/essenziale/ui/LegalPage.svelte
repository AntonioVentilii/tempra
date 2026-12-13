<script lang="ts">
	import Dot from '#lib/components/looks/essenziale/ui/Dot.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { isLegalDraft } from '#lib/utils/legal.utils.js';
	import type { Snippet } from 'svelte';

	interface Props {
		/** Names the page's copy (`<page>.title`, `.lead`, `.updated`) and its `data-tid`. */
		page: 'privacy' | 'terms';
		/** The folded sections, and any action after them. */
		children: Snippet;
	}

	let { page, children }: Props = $props();
</script>

<!-- Long reading stays calm: the lead says it all, every section waits folded until asked. -->
<article class="flex flex-col gap-8 pt-6" data-tid={page}>
	<header class="flex flex-col gap-5">
		<Headline as="h1" text={t({ locale: $localeStore, key: `${page}.title` as I18nKey })} />
		<p class="max-w-prose text-xl">{t({ locale: $localeStore, key: `${page}.lead` as I18nKey })}</p>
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

	<p class="text-fg-2 text-xs">{t({ locale: $localeStore, key: `${page}.updated` as I18nKey })}</p>
</article>
