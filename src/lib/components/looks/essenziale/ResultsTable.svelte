<script lang="ts">
	import ResultsList from '#lib/components/looks/essenziale/ui/ResultsList.svelte';
	import { SQUAD_COLUMNS } from '#lib/components/looks/essenziale/ui/results.columns.js';
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ResultsTableProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { results, onRefresh }: ResultsTableProps = $props();
</script>

<Section title={t({ locale: $localeStore, key: 'coach.recent' })}>
	{#snippet action()}
		<TextButton
			label={t({ locale: $localeStore, key: 'coach.results.refresh' })}
			onclick={onRefresh}
		/>
	{/snippet}
	<ResultsList {results} columns={SQUAD_COLUMNS} />
</Section>
