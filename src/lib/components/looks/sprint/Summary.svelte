<script lang="ts">
	import GoButton from '#lib/components/looks/sprint/ui/GoButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SummaryProps } from '#lib/types/look.js';
	import { formatPercent, formatRt } from '#lib/utils/format.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { isNewBest } from '#lib/utils/progress.utils.js';
	import { verdictOf } from '#lib/utils/scoring.utils.js';
	import { onMount } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';

	/** The earlier blocks drawn as laps beside this one. */
	const LAPS = 7;
	/** The digits roll into place, then the tiles flip and the bars run. */
	const ROLL_AT_MS = 150;
	const BARS_AT_MS = 1100;
	const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

	let { result, nextDifficulty, history, progress, onBack }: SummaryProps = $props();

	let rolled = $state(false);
	let bars = $state(false);

	const previous = $derived(history[0]?.index);
	const record = $derived(isNewBest({ index: result.index, best: progress.best }));
	const kpis = $derived<{ key: I18nKey; value: string | number }[]>([
		{ key: 'summary.accuracy', value: formatPercent(result.accuracy) },
		{ key: 'summary.rt', value: formatRt(result.mean_rt_ms) },
		{ key: 'summary.score', value: result.score }
	]);
	const bestGame = $derived(Math.max(1, ...result.games.map((g) => g.score)));
	const laps = $derived([...history.slice(0, LAPS).map((b) => b.index), result.index].reverse());
	const tallest = $derived(Math.max(1, ...laps));

	onMount(() => {
		const timers = [
			setTimeout(() => (rolled = true), motionMs(ROLL_AT_MS)),
			setTimeout(() => (bars = true), motionMs(BARS_AT_MS))
		];

		return () => timers.forEach(clearTimeout);
	});
</script>

<!-- The finish of a race: a chequered line, the title running in, the index on a stadium
     scoreboard with the change since the last block and the record, three tiles flipping in,
     a split per game, the last laps, then the volt start line again. -->
<div class="flex flex-1 flex-col gap-4 pb-6">
	<div class="checker -mx-4 h-5" aria-hidden="true"></div>
	<h2 class="text-accent text-6xl" in:fly={{ x: -80, duration: motionMs(420), easing: cubicOut }}>
		{t({ locale: $localeStore, key: 'summary.title' })}
	</h2>

	<section class="board border-bg-3 relative border-[3px] px-4 pt-3 pb-4">
		<p class="label">{t({ locale: $localeStore, key: 'summary.index' })}</p>
		<p class="heading tnum text-accent-2 flex text-[8.5rem] leading-none" aria-hidden="true">
			{#each String(result.index).split('') as digit, i (i)}
				<span class="digit">
					<span
						class="strip"
						style:translate="0 {rolled ? -Number(digit) : 0}em"
						style:transition-delay="{i * 160}ms"
					>
						{#each DIGITS as d (d)}<span>{d}</span>{/each}
					</span>
				</span>
			{/each}
		</p>
		<p class="sr-only" data-kpi-value>{result.index}</p>
		{#if nonNullish(previous)}
			{@const delta = result.index - previous}
			<p
				class={[
					'heading tnum text-on-accent absolute top-8 right-4 -skew-x-12 px-3.5 pt-1.5 pb-1 text-4xl leading-none',
					delta < 0 ? 'bg-bad' : 'bg-accent'
				]}
			>
				{delta >= 0 ? '+' : ''}{delta}
				<span class="sr-only">{t({ locale: $localeStore, key: 'summary.delta' })}</span>
			</p>
		{/if}
		{#if record}
			<p class="heading text-accent absolute right-4 bottom-4 text-lg tracking-[.1em]">
				{t({ locale: $localeStore, key: 'progress.record.new' })}
			</p>
		{/if}
	</section>

	<p class="text-fg-2 font-semibold">
		{t({ locale: $localeStore, key: `summary.verdict.${verdictOf(result.accuracy)}` })}
		{#if nonNullish(nextDifficulty) && nextDifficulty !== result.difficulty}
			<span class="text-cool">
				{t({ locale: $localeStore, key: 'summary.next.level', values: { level: nextDifficulty } })}
			</span>
		{/if}
	</p>

	<dl class="grid grid-cols-3 gap-2">
		{#each kpis as kpi, i (kpi.key)}
			<div
				class="tile bg-bg-3 border-accent flex min-h-20 flex-col-reverse justify-end border-t-[3px] px-3 pt-2.5 pb-2"
				style:animation-delay="{500 + i * 140}ms"
			>
				<dt class="text-fg-2 text-[0.7rem] font-semibold tracking-[.14em] uppercase">
					{t({ locale: $localeStore, key: kpi.key })}
				</dt>
				<dd class="heading tnum text-3xl leading-none" data-kpi-value>{kpi.value}</dd>
			</div>
		{/each}
	</dl>

	<ul class="flex flex-col gap-2.5">
		{#each result.games as split, i (i)}
			<li class="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-2.5">
				<span class="heading truncate text-xl">
					{t({ locale: $localeStore, key: `game.${split.game}.name` as I18nKey })}
				</span>
				<span class="lane h-4" aria-hidden="true">
					<i
						class="bg-accent block h-full"
						style:width="{bars ? (Math.max(0, split.score) / bestGame) * 100 : 0}%"
						style:transition-delay="{i * 140}ms"
					></i>
				</span>
				<b class="heading tnum text-right text-xl">{split.correct}/{split.correct + split.wrong}</b>
			</li>
		{/each}
	</ul>

	{#if laps.length > 1}
		<div>
			<p class="label">{t({ locale: $localeStore, key: 'athlete.history' })}</p>
			<div class="mt-1.5 flex h-16 items-end gap-1.5" aria-hidden="true">
				{#each laps as lap, i (i)}
					<i
						class={['lap max-w-9 flex-1', i === laps.length - 1 ? 'bg-accent' : 'bg-bg-3']}
						style:height="{bars ? (lap / tallest) * 100 : 0}%"
						style:transition-delay="{300 + i * 50}ms"
					></i>
				{/each}
			</div>
		</div>
	{/if}

	<div class="-mx-2 mt-auto pt-2">
		<GoButton label={t({ locale: $localeStore, key: 'summary.back' })} onclick={onBack} />
	</div>
</div>

<style>
	.checker {
		background:
			repeating-linear-gradient(90deg, var(--fg) 0 10px, var(--bg) 10px 20px) 0 0 / 20px 10px
				repeat-x,
			repeating-linear-gradient(90deg, var(--bg) 0 10px, var(--fg) 10px 20px) 0 10px / 20px 10px
				repeat-x;
	}

	/* A dot-matrix board: the digits glow amber on black. */
	.board {
		background:
			radial-gradient(circle, color-mix(in srgb, var(--fg) 6%, transparent) 1px, transparent 1.6px)
				0 0 / 7px 7px,
			#000;
	}

	.board .text-accent-2 {
		text-shadow: 0 0 18px color-mix(in srgb, var(--accent-2) 60%, transparent);
	}

	.digit {
		height: 1em;
		overflow: hidden;
		padding-right: 0.06em;
	}

	.strip {
		display: flex;
		flex-direction: column;
		transition: translate 1s cubic-bezier(0.2, 0.9, 0.25, 1.05);
	}

	.strip span {
		height: 1em;
	}

	.tile {
		animation: flip 0.42s cubic-bezier(0.33, 1, 0.68, 1) backwards;
		transform-origin: top;
	}

	@keyframes flip {
		from {
			transform: perspective(500px) rotateX(-90deg);
			opacity: 0;
		}
	}

	/* Set like a heading, but a unit stays as written (ms, not MS). */
	dd {
		text-transform: none;
	}

	.lane {
		background: repeating-linear-gradient(135deg, var(--bg-3) 0 8px, var(--bg-2) 8px 16px);
	}

	.lane i {
		transition: width 0.7s cubic-bezier(0.2, 0.9, 0.3, 1);
	}

	.lap {
		clip-path: polygon(30% 0, 100% 0, 70% 100%, 0 100%);
		transition: height 0.5s cubic-bezier(0.2, 1.3, 0.4, 1);
	}
</style>
