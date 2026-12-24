<script lang="ts">
	import ResultFeed from '#lib/components/looks/spogliatoio/ui/ResultFeed.svelte';
	import TextAction from '#lib/components/looks/spogliatoio/ui/TextAction.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHistoryProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { name, results, busy, onClose, onDelete }: AthleteHistoryProps = $props();
</script>

<!-- One athlete's blocks, as their thread, open under the roster until the coach closes it. -->
<section class="bg-bg-2/50 -mx-4 flex flex-col gap-3 px-4 py-4" data-tid="athlete-history">
	<header class="flex items-baseline justify-between gap-3">
		<h2 class="text-xl">
			{t({ locale: $localeStore, key: 'coach.athlete.history', values: { name } })}
		</h2>
		<TextAction label={t({ locale: $localeStore, key: 'coach.athlete.back' })} onclick={onClose} />
	</header>
	<ResultFeed {results} />
	{#if nonNullish(onDelete)}
		<button
			class="text-bad cursor-pointer self-center py-1 text-sm underline underline-offset-4"
			data-tid="athlete-delete"
			disabled={busy}
			onclick={onDelete}
		>
			{t({ locale: $localeStore, key: 'coach.athlete.delete' })}
		</button>
	{/if}
</section>
