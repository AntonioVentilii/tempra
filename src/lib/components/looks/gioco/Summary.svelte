<script lang="ts">
	import ActionButton from '#lib/components/looks/gioco/ui/ActionButton.svelte';
	import Bubble from '#lib/components/looks/gioco/ui/Bubble.svelte';
	import LevelBar from '#lib/components/looks/gioco/ui/LevelBar.svelte';
	import Star from '#lib/components/looks/gioco/ui/Star.svelte';
	import Stars from '#lib/components/looks/gioco/ui/Stars.svelte';
	import Tempo from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SummaryProps } from '#lib/types/look.js';
	import { formatPercent, formatRt } from '#lib/utils/format.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import {
		isPersonalBest,
		levelAt,
		personalBest,
		starsOf,
		xpOf
	} from '#lib/utils/progress.utils.js';
	import { verdictOf } from '#lib/utils/scoring.utils.js';
	import { onMount, untrack } from 'svelte';
	import { backOut, cubicOut } from 'svelte/easing';
	import { prefersReducedMotion, Tween } from 'svelte/motion';
	import { fade, scale } from 'svelte/transition';

	/** Stars and confetti pop, the index counts up, then the records, then the XP fills. */
	const INDEX_AT_MS = 600;
	const INDEX_MS = 1000;
	const XP_MS = 1400;
	const STEP_AT_MS = [200, 1300, 1700];
	/** The last bit of confetti has fallen: it leaves the page. */
	const CONFETTI_DONE_MS = 3400;
	const POP = { start: 0.2, duration: motionMs(450), easing: backOut };

	// A burst of volt, white and blue bits from under the stars, each its own way.
	const CONFETTI_COLORS = ['var(--accent)', 'var(--fg)', 'var(--cool)'];
	const confetti = Array.from({ length: 26 }, (_, i) => ({
		dx: Math.round((Math.random() - 0.5) * 380),
		dy: Math.round(-120 - Math.random() * 220),
		turn: Math.round((Math.random() - 0.5) * 900),
		color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
		delay: Math.round(Math.random() * 700),
		width: 3 + Math.round(Math.random() * 3),
		round: i % 3 === 0
	}));

	let { result, nextDifficulty, history, onBack }: SummaryProps = $props();

	const gained = untrack(() => xpOf([result]));
	const xpBefore = untrack(() => xpOf(history));
	const levelBefore = levelAt(xpBefore).level;
	const index = new Tween(0, { easing: cubicOut });
	const xp = new Tween(xpBefore, { easing: cubicOut });
	let step = $state(0);
	let confettiDone = $state(false);

	const stars = $derived(starsOf(result.accuracy));
	const record = $derived(isPersonalBest({ result, earlier: history }));
	const best = $derived(personalBest(history));
	const level = $derived(levelAt(xp.current));
	const reached = $derived(level.level > levelBefore);
	const kpis = $derived<{ key: I18nKey; value: string | number }[]>([
		{ key: 'summary.accuracy', value: formatPercent(result.accuracy) },
		{ key: 'summary.rt', value: formatRt(result.mean_rt_ms) },
		{ key: 'summary.score', value: result.score }
	]);

	onMount(() => {
		const timers = [
			...STEP_AT_MS.map((at, i) => setTimeout(() => (step = i + 1), motionMs(at))),
			setTimeout(
				() => void index.set(result.index, { duration: motionMs(INDEX_MS) }),
				motionMs(INDEX_AT_MS)
			),
			setTimeout(
				() => void xp.set(xpBefore + gained, { duration: motionMs(XP_MS) }),
				motionMs(STEP_AT_MS[2])
			),
			setTimeout(() => (confettiDone = true), motionMs(CONFETTI_DONE_MS))
		];

		return () => timers.forEach(clearTimeout);
	});
</script>

<!-- Tempo jumps for joy under the stars and says how it went; the index, the records, the XP. -->
<div class="relative flex flex-1 flex-col items-center gap-3 pb-6">
	{#if step >= 1 && !confettiDone && !prefersReducedMotion.current}
		<div
			class="pointer-events-none absolute inset-x-0 top-24 flex justify-center"
			aria-hidden="true"
		>
			{#each confetti as bit, i (i)}
				<i
					class="confetti"
					style:--dx="{bit.dx}px"
					style:--dy="{bit.dy}px"
					style:--turn="{bit.turn}deg"
					style:--delay="{bit.delay}ms"
					style:background={bit.color}
					style:width="{bit.width}px"
					style:height="{bit.round ? bit.width : bit.width * 1.8}px"
					style:border-radius={bit.round ? '50%' : '2px'}
				></i>
			{/each}
		</div>
	{/if}

	<h2 class="label">{t({ locale: $localeStore, key: 'summary.title' })}</h2>

	<div class="flex h-20 items-end justify-center">
		{#if step >= 1}
			<Stars n={stars} class="items-end gap-2">
				{#snippet star(s, on)}
					<div
						class={{ '-translate-y-3': s === 1 }}
						in:scale={{
							start: 0,
							duration: motionMs(520),
							delay: motionMs(150 + s * 260),
							easing: backOut
						}}
					>
						<Star {on} size={s === 1 ? 74 : 58} />
					</div>
				{/snippet}
			</Stars>
		{/if}
	</div>

	<div class="flex items-center gap-2">
		<Tempo mood="party" size={120} />
		{#if step >= 1}
			<div in:scale={{ ...POP, delay: motionMs(500) }}>
				<Bubble tail="left">
					<p class="max-w-44 leading-snug">
						{t({ locale: $localeStore, key: `summary.verdict.${verdictOf(result.accuracy)}` })}
					</p>
				</Bubble>
			</div>
		{/if}
	</div>

	<section
		class="bg-bg-2 border-line flex w-full flex-col items-center gap-2 rounded-2xl border p-4"
	>
		<p class="label">{t({ locale: $localeStore, key: 'summary.index' })}</p>
		<p class="heading tnum text-accent text-8xl leading-none" data-kpi-value>
			{Math.round(index.current)}
		</p>
		{#if step >= 2}
			<div
				class="flex flex-wrap justify-center gap-2 text-sm font-bold"
				in:fade={{ duration: motionMs(200) }}
			>
				<span class="bg-accent-2 text-on-accent rounded-lg px-3 py-1" in:scale={POP}>
					{#if record}
						{t({ locale: $localeStore, key: 'progress.record.new' })}
					{:else if nonNullish(best)}
						{t({
							locale: $localeStore,
							key: 'progress.record.gap',
							values: { n: best - result.index }
						})}
					{/if}
				</span>
				{#if nonNullish(nextDifficulty) && nextDifficulty !== result.difficulty}
					<span class="bg-cool text-on-accent rounded-lg px-3 py-1" in:scale={POP}>
						{t({
							locale: $localeStore,
							key: 'summary.next.level',
							values: { level: nextDifficulty }
						})}
					</span>
				{/if}
			</div>
		{/if}
	</section>

	<dl class="grid w-full grid-cols-3 gap-2.5">
		{#each kpis as kpi (kpi.key)}
			<div
				class="bg-bg-2 border-line flex flex-col-reverse items-center rounded-2xl border px-1.5 py-2.5"
			>
				<dt class="text-fg-2 text-xs">{t({ locale: $localeStore, key: kpi.key })}</dt>
				<dd class="heading tnum text-2xl" data-kpi-value>{kpi.value}</dd>
			</div>
		{/each}
	</dl>

	<div class="flex w-full flex-col gap-1">
		<LevelBar at={level} {reached} />
		{#if step >= 3}
			<p class="text-accent text-center text-sm font-bold" in:scale={POP}>
				{reached
					? t({ locale: $localeStore, key: 'progress.level.up', values: { level: level.level } })
					: t({ locale: $localeStore, key: 'progress.xp.gain', values: { n: gained } })}
			</p>
		{/if}
	</div>

	<div class="mt-auto w-full pt-3">
		<ActionButton label={t({ locale: $localeStore, key: 'summary.back' })} onclick={onBack} />
	</div>
</div>

<style>
	/* Set like a heading, but a unit stays as written (ms, not MS). */
	dd {
		text-transform: none;
	}

	.confetti {
		position: absolute;
		top: 0;
		opacity: 0;
		animation: confetti 2.6s cubic-bezier(0.2, 0.7, 0.4, 1) var(--delay) forwards;
	}

	@keyframes confetti {
		0% {
			opacity: 0.9;
			transform: translate(0, 0) rotate(0);
		}
		35% {
			opacity: 0.9;
			transform: translate(var(--dx), var(--dy)) rotate(calc(var(--turn) / 2));
		}
		100% {
			opacity: 0;
			transform: translate(calc(var(--dx) * 1.2), calc(var(--dy) + 420px)) rotate(var(--turn));
		}
	}
</style>
