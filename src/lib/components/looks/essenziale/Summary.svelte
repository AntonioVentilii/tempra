<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import BigNumber from '#lib/components/looks/essenziale/ui/BigNumber.svelte';
	import { RECENT_BLOCKS } from '#lib/components/looks/essenziale/ui/recent.js';
	import Sparkline from '#lib/components/ui/Sparkline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SummaryProps } from '#lib/types/look.js';
	import { formatPercent, formatRt } from '#lib/utils/format.utils.js';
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
	let step = $state(0);

	const previous = $derived(history.at(0));
	// The trend ends with `result`, so it takes one block fewer from before it.
	const trend = $derived([
		...history
			.slice(0, RECENT_BLOCKS - 1)
			.map((b) => b.index)
			.reverse(),
		result.index
	]);

	onMount(() => {
		void index.set(result.index, { duration: motionMs(COUNT_MS) });
		const timers = STEP_AT_MS.map((at, i) => setTimeout(() => (step = i + 1), motionMs(at)));

		return () => timers.forEach(clearTimeout);
	});
</script>

<div class="flex flex-1 flex-col">
	<div class="flex flex-1 flex-col justify-center gap-3 py-10">
		<h2 class="label title">{t({ locale: $localeStore, key: 'summary.title' })}</h2>
		<div>
			<p class="label">{t({ locale: $localeStore, key: 'summary.index' })}</p>
			<BigNumber size="huge" value={Math.round(index.current)} data-kpi-value />
		</div>
		{#if step >= 1 && nonNullish(previous)}
			<p class="text-xl" in:fly={ARRIVE}>
				<b class="tnum font-semibold">
					{result.index >= previous.index ? '+' : ''}{result.index - previous.index}
				</b>
				<span class="text-fg-2">{t({ locale: $localeStore, key: 'summary.delta' })}</span>
			</p>
		{/if}
		{#if step >= 2 && trend.length > 1}
			<div class="mt-2" in:fly={ARRIVE}>
				<Sparkline
					values={trend}
					width={208}
					height={48}
					label={t({ locale: $localeStore, key: 'summary.index' })}
				/>
			</div>
		{/if}
		{#if step >= 3}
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
		{#if step >= 4}
			<dl class="mt-6 grid grid-cols-3 gap-4" in:fly={ARRIVE}>
				<div>
					<dt class="label">{t({ locale: $localeStore, key: 'summary.accuracy' })}</dt>
					<dd><BigNumber size="mid" value={formatPercent(result.accuracy)} data-kpi-value /></dd>
				</div>
				<div>
					<dt class="label">{t({ locale: $localeStore, key: 'summary.rt' })}</dt>
					<dd><BigNumber size="mid" value={formatRt(result.mean_rt_ms)} data-kpi-value /></dd>
				</div>
				<div>
					<dt class="label">{t({ locale: $localeStore, key: 'summary.score' })}</dt>
					<dd><BigNumber size="mid" value={result.score} data-kpi-value /></dd>
				</div>
			</dl>
		{/if}
	</div>
	{#if step >= 5}
		<div in:fly={ARRIVE}>
			<ActionBar label={t({ locale: $localeStore, key: 'summary.back' })} onclick={onBack} />
		</div>
	{/if}
</div>

<style>
	/* A small heading: the body face, which the heading rule would otherwise set to the display one. */
	.title {
		font-family: var(--font-body);
	}
</style>
