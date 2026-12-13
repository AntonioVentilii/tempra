<script lang="ts">
	import ResultsList from '#lib/components/looks/essenziale/ResultsList.svelte';
	import { BLOCK_COLUMNS } from '#lib/components/looks/essenziale/results.columns.js';
	import Section from '#lib/components/looks/essenziale/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHistoryProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { name, results, onClose, onDelete }: AthleteHistoryProps = $props();
</script>

<Section
	title={t({ locale: $localeStore, key: 'coach.athlete.history', values: { name } })}
	data-tid="athlete-history"
>
	{#snippet action()}
		<TextButton onclick={onClose}>
			{t({ locale: $localeStore, key: 'coach.athlete.back' })}
		</TextButton>
	{/snippet}
	<ResultsList {results} columns={BLOCK_COLUMNS} />
	{#if results.length > 0}
		<TextButton class="text-bad self-start" data-tid="athlete-delete" onclick={onDelete}>
			{t({ locale: $localeStore, key: 'coach.athlete.delete' })}
		</TextButton>
	{/if}
</Section>
