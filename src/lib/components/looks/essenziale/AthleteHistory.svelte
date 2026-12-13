<script lang="ts">
	import ResultsList from '#lib/components/looks/essenziale/ResultsList.svelte';
	import { BLOCK_COLUMNS } from '#lib/components/looks/essenziale/results.columns.js';
	import Fold from '#lib/components/looks/essenziale/ui/Fold.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHistoryProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { name, results, onClose, onDelete }: AthleteHistoryProps = $props();
</script>

<!-- The chosen athlete's blocks, open under the roster; keyed so every athlete opens unfolded. -->
<section class="pt-8" data-tid="athlete-history">
	{#key name}
		<Fold title={t({ locale: $localeStore, key: 'coach.athlete.history', values: { name } })} open>
			<div class="flex flex-col gap-4">
				<ResultsList {results} columns={BLOCK_COLUMNS} />
				<div class="flex flex-wrap gap-x-6 gap-y-2">
					{#if results.length > 0}
						<TextButton
							label={t({ locale: $localeStore, key: 'coach.athlete.delete' })}
							data-tid="athlete-delete"
							onclick={onDelete}
						/>
					{/if}
					<TextButton
						label={t({ locale: $localeStore, key: 'coach.athlete.back' })}
						onclick={onClose}
					/>
				</div>
			</div>
		</Fold>
	{/key}
</section>
