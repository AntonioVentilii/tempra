<script lang="ts">
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import type { Snippet } from 'svelte';

	interface Props {
		error: string | undefined;
		children: Snippet;
	}

	let { error, children }: Props = $props();
</script>

<!-- The frame of the account page itself (sign-in, code, profile): the one word, the view's own fields, then the last failure if any. -->
<section class="flex flex-col gap-8 pt-12" data-tid="account">
	<Headline as="h1" text={t({ locale: $localeStore, key: 'account.title' })} />
	{@render children()}
	{#if nonNullish(error)}
		<p class="text-bad" role="alert" data-tid="account-error">{error}</p>
	{/if}
</section>
