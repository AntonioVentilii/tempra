<script lang="ts">
	import ResultsList from '#lib/components/looks/essenziale/ui/ResultsList.svelte';
	import { BLOCK_COLUMNS } from '#lib/components/looks/essenziale/ui/results.columns.js';
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHistoryProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { name, results, busy, onClose, onDelete }: AthleteHistoryProps = $props();
</script>

<!-- The chosen athlete's blocks, open under the roster until the coach closes them. -->
<Section
	title={t({ locale: $localeStore, key: 'coach.athlete.history', values: { name } })}
	data-tid="athlete-history"
>
	{#snippet action()}
		<TextButton label={t({ locale: $localeStore, key: 'coach.athlete.back' })} onclick={onClose} />
	{/snippet}
	<ResultsList {results} columns={BLOCK_COLUMNS} />
	{#if nonNullish(onDelete)}
		<TextButton
			label={t({ locale: $localeStore, key: 'coach.athlete.delete' })}
			data-tid="athlete-delete"
			disabled={busy}
			onclick={onDelete}
		/>
	{/if}
</Section>
