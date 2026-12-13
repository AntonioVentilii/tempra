<script lang="ts">
	import ResultsList from '#lib/components/looks/essenziale/ResultsList.svelte';
	import {
		ATHLETE_COLUMN,
		BLOCK_COLUMNS
	} from '#lib/components/looks/essenziale/results.columns.js';
	import Section from '#lib/components/looks/essenziale/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ResultsTableProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { results, onRefresh }: ResultsTableProps = $props();
</script>

<Section title={t({ locale: $localeStore, key: 'coach.recent' })}>
	{#snippet action()}
		<TextButton onclick={onRefresh}>
			{t({ locale: $localeStore, key: 'coach.results.refresh' })}
		</TextButton>
	{/snippet}
	<ResultsList {results} columns={[ATHLETE_COLUMN, ...BLOCK_COLUMNS]} />
</Section>
