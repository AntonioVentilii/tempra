<script lang="ts">
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import ResultMessage from '#lib/components/looks/spogliatoio/ui/ResultMessage.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { RemoteResult } from '#lib/types/result.js';
	import { t } from '#lib/utils/i18n.utils.js';

	interface Props {
		/** Newest first, as the coach page reads them. */
		results: RemoteResult[];
	}

	let { results }: Props = $props();

	// The room reads down to now: the newest block last.
	const feed = $derived([...results].reverse());
</script>

<!-- Blocks arriving in the coach's room, each as its athlete's message; Tempra says when there are none. -->
{#each feed as row (row.id)}
	<ResultMessage {row} />
{:else}
	<Message from="app"><p>{t({ locale: $localeStore, key: 'coach.results.empty' })}</p></Message>
{/each}
