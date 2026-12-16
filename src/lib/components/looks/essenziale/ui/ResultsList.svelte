<script lang="ts">
	import type { ResultColumn } from '#lib/components/looks/essenziale/ui/results.columns.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { RemoteResult } from '#lib/types/result.js';
	import { t } from '#lib/utils/i18n.utils.js';

	interface Props {
		results: RemoteResult[];
		columns: ResultColumn[];
	}

	let { results, columns }: Props = $props();

	const align = (column: ResultColumn) => (column.numeric ? 'text-right' : 'text-left');
</script>

{#if results.length === 0}
	<p class="text-fg-2">{t({ locale: $localeStore, key: 'coach.results.empty' })}</p>
{:else}
	<div class="overflow-x-auto">
		<table class="tnum w-full border-collapse text-sm">
			<thead>
				<tr class="text-fg-2 text-xs">
					{#each columns as column (column.head)}
						<th class="px-2 py-2 font-normal first:pl-0 {align(column)}">
							{t({ locale: $localeStore, key: column.head })}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each results as row (row.id)}
					<tr class="border-line border-t" data-tid="result">
						{#each columns as column (column.head)}
							<td class="px-2 py-3 whitespace-nowrap first:pl-0 {align(column)}">
								{column.cell({ row, locale: $localeStore })}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
