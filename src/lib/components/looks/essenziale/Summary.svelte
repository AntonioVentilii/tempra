<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import BigNumber from '#lib/components/looks/essenziale/ui/BigNumber.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SummaryProps } from '#lib/types/look.js';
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
	const STEP_AT_MS = [1300, 1700, 2100];
	const ARRIVE_MS = 350;

	let { result, nextDifficulty, onBack }: SummaryProps = $props();

	const index = new Tween(0, { easing: cubicOut });
	let step = $state(0);

	const verdict = $derived(verdictOf(result.accuracy));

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
		{#if step >= 1}
			<p class="max-w-sm text-2xl font-semibold" in:fly={{ y: 10, duration: motionMs(ARRIVE_MS) }}>
				{t({ locale: $localeStore, key: `summary.verdict.${verdict}` })}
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
		{#if step >= 2}
			<dl class="mt-6 grid grid-cols-3 gap-4" in:fly={{ y: 10, duration: motionMs(ARRIVE_MS) }}>
				<div>
					<dt class="label">{t({ locale: $localeStore, key: 'summary.accuracy' })}</dt>
					<dd>
						<BigNumber size="mid" value="{Math.round(result.accuracy * 100)}%" data-kpi-value />
					</dd>
				</div>
				<div>
					<dt class="label">{t({ locale: $localeStore, key: 'summary.rt' })}</dt>
					<dd>
						<BigNumber
							size="mid"
							value={nonNullish(result.mean_rt_ms) ? `${result.mean_rt_ms} ms` : '–'}
							data-kpi-value
						/>
					</dd>
				</div>
				<div>
					<dt class="label">{t({ locale: $localeStore, key: 'summary.score' })}</dt>
					<dd><BigNumber size="mid" value={result.score} data-kpi-value /></dd>
				</div>
			</dl>
		{/if}
	</div>
	{#if step >= 3}
		<div in:fly={{ y: 10, duration: motionMs(ARRIVE_MS) }}>
			<ActionBar
				label={t({ locale: $localeStore, key: 'summary.done' })}
				detail={t({ locale: $localeStore, key: 'summary.back' })}
				onclick={onBack}
			/>
		</div>
	{/if}
</div>

<style>
	.title {
		font-family: var(--font-body);
		font-style: normal;
	}
</style>
