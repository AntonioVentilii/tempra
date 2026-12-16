<script lang="ts">
	import ResultFeed from '#lib/components/looks/spogliatoio/ui/ResultFeed.svelte';
	import TextAction from '#lib/components/looks/spogliatoio/ui/TextAction.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ResultsTableProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { results, onRefresh }: ResultsTableProps = $props();
</script>

<!-- The squad's latest blocks arriving in the coach's room. -->
<section class="flex flex-col gap-3 pt-8">
	<header class="flex items-baseline justify-between gap-3">
		<h2 class="text-2xl">{t({ locale: $localeStore, key: 'coach.recent' })}</h2>
		<TextAction
			label={t({ locale: $localeStore, key: 'coach.results.refresh' })}
			onclick={onRefresh}
		/>
	</header>
	<ResultFeed {results} />
</section>
