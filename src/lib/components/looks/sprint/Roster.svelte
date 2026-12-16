<script lang="ts">
	import AthleteStats from '#lib/components/ui/AthleteStats.svelte';
	import Sparkline from '#lib/components/ui/Sparkline.svelte';
	import { SPARKLINE_BLOCKS } from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { RosterProps } from '#lib/types/look.js';
	import type { AthleteStatus, Trend } from '#lib/types/roster.js';
	import { MISSING_VALUE } from '#lib/utils/format.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { inBlockCount, rankedByIndex, statusTextOf } from '#lib/utils/roster.utils.js';
	import { onMount } from 'svelte';

	let { roster, selected, onSelect }: RosterProps = $props();

	/** Where on the track a runner stands: the leader just before the finish, no block yet on the start line. */
	const START = 4;
	const LEAD = 64;
	// In a block a volt bib, on the app a chalk one, away only its outline: white on the track reads.
	const BIB: Record<AthleteStatus, string> = {
		block: 'bg-accent border-accent text-on-accent',
		online: 'bg-fg border-fg text-on-accent',
		offline: 'border-white text-white'
	};
	const TREND_MARK: Record<Trend, string> = { up: '▲', down: '▼', flat: '■' };
	const TREND_TONE: Record<Trend, string> = {
		up: 'text-accent',
		down: 'text-bad',
		flat: 'text-fg-2'
	};

	// The runners leave the blocks and run to their place once the board is on screen.
	let placed = $state(false);

	const ranking = $derived(rankedByIndex(roster));
	const running = $derived(inBlockCount(roster));
	const leader = $derived(Math.max(1, ...roster.map((a) => a.lastIndex ?? 0)));
	const placeOf = (index: number | undefined) =>
		placed ? START + ((index ?? 0) / leader) * (LEAD - START) : START;

	onMount(() => {
		const timer = setTimeout(() => (placed = true), motionMs(60));

		return () => clearTimeout(timer);
	});
</script>

<!-- The coach's race board: the squad on a running track, each athlete a bib ahead or behind by
     their latest index (whoever is in a block runs, whoever is away is an outline), then the ranking,
     which is the list the coach opens an athlete from. The track only draws the ranking. -->
<section class="flex flex-col gap-4 pt-6" data-tid="roster">
	<header class="flex items-end justify-between gap-3">
		<h2 class="text-accent text-5xl">{t({ locale: $localeStore, key: 'coach.roster' })}</h2>
		{#if roster.length > 0}
			<p class="heading flex items-center gap-2 text-xl">
				<i
					class={['size-2.5 rounded-full', running > 0 ? 'live bg-bad' : 'bg-fg-2']}
					aria-hidden="true"
				></i>
				<span class="tnum">{running}</span>
				{t({ locale: $localeStore, key: 'coach.status.block.now' })}
			</p>
		{/if}
	</header>

	{#if roster.length === 0}
		<p class="text-fg-2 border-line border-y-2 border-dashed py-6 text-center">
			{t({ locale: $localeStore, key: 'coach.roster.empty' })}
		</p>
	{:else}
		<div class="relative -mx-4 my-3 -skew-y-3 bg-(--tartan) py-1" aria-hidden="true">
			{#each roster as athlete, i (athlete.name)}
				<div class="relative h-11 border-b-2 border-white/55 last:border-b-0">
					<span
						class="heading absolute top-1/2 left-2 -translate-y-1/2 skew-y-3 text-xl text-white"
					>
						{i + 1}
					</span>
					<!-- As wide as the lane, so its own percent moves it along the lane, on the compositor. -->
					<span
						class={['runner absolute inset-0 flex items-center', athlete.status]}
						style:translate="{placeOf(athlete.lastIndex)}% 0"
						style:transition-delay="{i * 90}ms"
					>
						<span
							class={[
								'bib heading -skew-x-12 skew-y-3 border-2 px-2.5 pt-1 pb-0.5 text-lg leading-none',
								BIB[athlete.status]
							]}
						>
							{athlete.name}
						</span>
					</span>
				</div>
			{/each}
			<span class="finish absolute inset-y-0 right-[8%] w-3"></span>
		</div>

		<ol class="flex flex-col">
			{#each ranking as athlete, i (athlete.name)}
				{@const open = selected === athlete.name}
				<li class={['row border-bg-3 border-b', { 'bg-bg-2': open }]} style:--i={i}>
					<button
						class="grid w-full cursor-pointer grid-cols-[2rem_1fr_1.5rem_3.5rem] items-center gap-x-2 py-2.5 text-left"
						aria-pressed={open}
						onclick={() => onSelect(athlete.name)}
					>
						<span class="heading tnum text-fg-2 text-2xl">{i + 1}</span>
						<span class="min-w-0">
							<span
								class={[
									'heading block truncate text-2xl',
									{ 'text-accent': i === 0, 'text-fg-2': athlete.status === 'offline' }
								]}
							>
								{athlete.name}
							</span>
							<span class="text-fg-2 block text-xs">
								{statusTextOf({ athlete, locale: $localeStore })} · {t({
									locale: $localeStore,
									key: 'coach.roster.blocks',
									values: { n: athlete.blocks }
								})}
							</span>
						</span>
						<span class={['text-sm', TREND_TONE[athlete.trend]]}>
							<span aria-hidden="true">{TREND_MARK[athlete.trend]}</span>
							<span class="sr-only">
								{t({ locale: $localeStore, key: `coach.trend.${athlete.trend}` })}
							</span>
						</span>
						<b class="heading tnum text-right text-3xl">{athlete.lastIndex ?? MISSING_VALUE}</b>
					</button>
					{#if open && athlete.blocks > 0}
						<div class="flex flex-col gap-2 px-2 pb-3">
							<p class="flex flex-wrap gap-x-6 gap-y-1"><AthleteStats {athlete} /></p>
							<Sparkline
								width={240}
								height={40}
								values={athlete.indices.slice(-SPARKLINE_BLOCKS)}
								label={t({ locale: $localeStore, key: 'summary.index' })}
							/>
						</div>
					{/if}
				</li>
			{/each}
		</ol>
	{/if}
</section>

<style>
	.live {
		animation: blink 1s steps(2) infinite;
	}

	@keyframes blink {
		50% {
			opacity: 0.2;
		}
	}

	.runner {
		transition: translate 1.1s cubic-bezier(0.25, 0.9, 0.3, 1);
	}

	/* In a block: the bib bobs and a volt trail runs behind it. */
	.runner.block .bib {
		position: relative;
		animation: bob 0.45s ease-in-out infinite alternate;
	}

	.runner.block .bib::before {
		content: '';
		position: absolute;
		top: 50%;
		translate: 0 -50%;
		right: 100%;
		width: 64px;
		height: 8px;
		background: linear-gradient(
			90deg,
			transparent,
			color-mix(in srgb, var(--accent) 80%, transparent)
		);
		clip-path: polygon(0 40%, 100% 0, 100% 100%, 0 60%);
	}

	@keyframes bob {
		to {
			translate: 0 -3px;
		}
	}

	.finish {
		background:
			repeating-linear-gradient(0deg, white 0 6px, black 6px 12px) 0 0 / 6px 12px repeat-y,
			repeating-linear-gradient(0deg, black 0 6px, white 6px 12px) 6px 0 / 6px 12px repeat-y;
	}

	.row {
		animation: in 0.32s cubic-bezier(0.33, 1, 0.68, 1) backwards;
		animation-delay: calc(500ms + var(--i) * 70ms);
	}

	@keyframes in {
		from {
			translate: 40px 0;
			opacity: 0;
		}
	}
</style>
