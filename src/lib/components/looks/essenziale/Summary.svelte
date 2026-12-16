<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import BigNumber from '#lib/components/looks/essenziale/ui/BigNumber.svelte';
	import { RECENT_BLOCKS } from '#lib/components/looks/essenziale/ui/recent.js';
	import Sparkline from '#lib/components/ui/Sparkline.svelte';
	import { revealSteps } from '#lib/components/ui/steps.svelte.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SummaryProps } from '#lib/types/look.js';
	import { blockKpisOf } from '#lib/utils/format.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { verdictOf } from '#lib/utils/scoring.utils.js';
	import { onMount } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import { fly } from 'svelte/transition';

	/** The index counts up, then the rest arrives one line at a time. */
	const COUNT_MS = 1100;
	const STEP_AT_MS = [1300, 1700, 2100, 2500, 2900];
	const ARRIVE = { y: 10, duration: motionMs(350) };

	let { result, nextDifficulty, history, onBack }: SummaryProps = $props();

	const index = new Tween(0, { easing: cubicOut });
	const steps = revealSteps(STEP_AT_MS);

	const previous = $derived(history.at(0));
	// The trend ends with `result`, so it takes one block fewer from before it.
	const trend = $derived([
		...history
			.slice(0, RECENT_BLOCKS - 1)
			.map((b) => b.index)
			.reverse(),
		result.index
	]);

	onMount(() => void index.set(result.index, { duration: motionMs(COUNT_MS) }));
</script>

<div class="flex flex-1 flex-col">
	<div class="flex flex-1 flex-col justify-center gap-3 py-10">
		<h2 class="label">{t({ locale: $localeStore, key: 'summary.title' })}</h2>
		<div>
			<p class="label">{t({ locale: $localeStore, key: 'summary.index' })}</p>
			<BigNumber size="huge" value={Math.round(index.current)} data-kpi-value />
		</div>
		{#if steps.current >= 1 && nonNullish(previous)}
			<p class="text-xl" in:fly={ARRIVE}>
				<b class="tnum font-semibold">
					{result.index >= previous.index ? '+' : ''}{result.index - previous.index}
				</b>
				<span class="text-fg-2">{t({ locale: $localeStore, key: 'summary.delta' })}</span>
			</p>
		{/if}
		{#if steps.current >= 2 && trend.length > 1}
			<div class="mt-2" in:fly={ARRIVE}>
				<Sparkline
					values={trend}
					width={208}
					height={48}
					label={t({ locale: $localeStore, key: 'summary.index' })}
				/>
			</div>
		{/if}
		{#if steps.current >= 3}
			<p class="mt-2 max-w-sm text-2xl font-semibold" in:fly={ARRIVE}>
				{t({ locale: $localeStore, key: `summary.verdict.${verdictOf(result.accuracy)}` })}
				{#if nonNullish(nextDifficulty) && nextDifficulty !== result.difficulty}
					<span class="text-fg-2 font-normal">
						{t({
							locale: $localeStore,
							key: 'summary.next.level',
							values: { level: nextDifficulty }
						})}
					</span>
				{/if}
			</p>
		{/if}
		{#if steps.current >= 4}
			<dl class="mt-6 grid grid-cols-3 gap-4" in:fly={ARRIVE}>
				{#each blockKpisOf(result) as kpi (kpi.key)}
					<div>
						<dt class="label">{t({ locale: $localeStore, key: kpi.key })}</dt>
						<dd><BigNumber size="mid" value={kpi.value} data-kpi-value /></dd>
					</div>
				{/each}
			</dl>
		{/if}
	</div>
	{#if steps.current >= 5}
		<div in:fly={ARRIVE}>
			<ActionBar label={t({ locale: $localeStore, key: 'summary.back' })} onclick={onBack} />
		</div>
	{/if}
</div>
