<script lang="ts">
	import Chip from '#lib/components/looks/spogliatoio/ui/Chip.svelte';
	import Composer from '#lib/components/looks/spogliatoio/ui/Composer.svelte';
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import Posted from '#lib/components/looks/spogliatoio/ui/Posted.svelte';
	import Send from '#lib/components/looks/spogliatoio/ui/Send.svelte';
	import Thread from '#lib/components/looks/spogliatoio/ui/Thread.svelte';
	import Room from '#lib/components/looks/spogliatoio/ui/Room.svelte';
	import Typed from '#lib/components/looks/spogliatoio/ui/Typed.svelte';
	import { SPARKLINE_BLOCKS } from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SummaryProps } from '#lib/types/look.js';
	import { formatPercent, formatRt } from '#lib/utils/format.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { indexTrendOf } from '#lib/utils/progress.utils.js';
	import { verdictOf } from '#lib/utils/scoring.utils.js';
	import { onMount } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import { fly } from 'svelte/transition';

	/** The block is posted and its index counts up, then the rest of the thread arrives. */
	const COUNT_MS = 900;
	const STEP_AT_MS = [1000, 1500, 2100];
	const ARRIVE = { y: 18, duration: motionMs(380), easing: cubicOut };

	let { result, nextDifficulty, history, onBack }: SummaryProps = $props();

	const index = new Tween(0, { easing: cubicOut });
	let step = $state(0);

	const previous = $derived(history.at(0));
	const delta = $derived(nonNullish(previous) ? result.index - previous.index : undefined);
	const trend = $derived(indexTrendOf({ blocks: history, latest: result, size: SPARKLINE_BLOCKS }));

	const kpis = $derived<{ key: I18nKey; value: string }[]>([
		{ key: 'summary.accuracy', value: formatPercent(result.accuracy) },
		{ key: 'summary.rt', value: formatRt(result.mean_rt_ms) },
		{ key: 'summary.score', value: String(result.score) }
	]);

	onMount(() => {
		void index.set(result.index, { duration: motionMs(COUNT_MS) });
		const timers = STEP_AT_MS.map((at, i) => setTimeout(() => (step = i + 1), motionMs(at)));

		return () => timers.forEach(clearTimeout);
	});
</script>

<!-- The block is posted in the room as the athlete's message, and Tempra answers with the verdict. -->
<Room>
	<Thread>
		<div class="flex flex-col" in:fly={ARRIVE}>
			<Posted
				block={result}
				who={t({ locale: $localeStore, key: 'summary.title' })}
				whoTag="h2"
				index={Math.round(index.current)}
				{trend}
			>
				{#if step >= 1 && nonNullish(delta)}
					<p class="mt-1" in:fly={ARRIVE}>
						<b class="heading tnum text-2xl">{delta >= 0 ? '+' : ''}{delta}</b>
						<span class="text-fg-2 text-sm">
							{t({ locale: $localeStore, key: 'summary.delta' })}
						</span>
					</p>
				{/if}
				<dl class="mt-3 grid grid-cols-3 gap-3">
					{#each kpis as kpi (kpi.key)}
						<div>
							<dt class="text-fg-2 text-[.7rem] leading-tight">
								{t({ locale: $localeStore, key: kpi.key })}
							</dt>
							<dd
								class="font-display tnum text-2xl leading-none font-extrabold italic"
								data-kpi-value
							>
								{kpi.value}
							</dd>
						</div>
					{/each}
				</dl>
			</Posted>
		</div>
		{#if step >= 2}
			<div class="flex flex-wrap justify-end gap-1.5" in:fly={ARRIVE}>
				{#each result.games as stats (stats.game)}
					<Chip class="tnum">
						{t({ locale: $localeStore, key: `game.${stats.game}.name` as I18nKey })}
						{stats.correct}/{stats.correct + stats.wrong}
					</Chip>
				{/each}
			</div>
		{/if}
		{#if step >= 3}
			<Message from="app">
				<Typed>
					<p class="text-lg leading-snug">
						{t({ locale: $localeStore, key: `summary.verdict.${verdictOf(result.accuracy)}` })}
					</p>
					{#if nonNullish(nextDifficulty) && nextDifficulty !== result.difficulty}
						<p class="text-fg-2 mt-1">
							{t({
								locale: $localeStore,
								key: 'summary.next.level',
								values: { level: nextDifficulty }
							})}
						</p>
					{/if}
				</Typed>
			</Message>
		{/if}
	</Thread>
	<Composer>
		<Send label={t({ locale: $localeStore, key: 'summary.back' })} onclick={onBack} />
	</Composer>
</Room>
