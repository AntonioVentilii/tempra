<script lang="ts">
	import '#lib/components/looks/gioco/ui/press.css';
	import { athleteColorOf } from '#lib/components/looks/gioco/athletes.js';
	import LevelBadge from '#lib/components/looks/gioco/ui/LevelBadge.svelte';
	import Tempo, { type Mood } from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import AthleteStats from '#lib/components/ui/AthleteStats.svelte';
	import Sparkline from '#lib/components/ui/Sparkline.svelte';
	import { SPARKLINE_BLOCKS } from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { RosterProps } from '#lib/types/look.js';
	import type { AthleteStatus } from '#lib/types/roster.js';
	import { MISSING_VALUE } from '#lib/utils/format.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { levelAt } from '#lib/utils/progress.utils.js';
	import { inBlockCount, statusTextOf } from '#lib/utils/roster.utils.js';

	let { roster, selected, onSelect }: RosterProps = $props();

	// Whoever is in a block runs, whoever is on the app waits on the toes, whoever is away rests.
	const MOOD: Record<AthleteStatus, Mood> = { block: 'run', online: 'idle', offline: 'sleep' };
</script>

<!-- The squad as a team of small runners, each in the athlete's own colour. -->
<section class="flex flex-col gap-4 pt-6" data-tid="roster">
	<header class="flex items-end justify-between gap-3">
		<h2 class="text-3xl">{t({ locale: $localeStore, key: 'coach.roster' })}</h2>
		{#if roster.length > 0}
			<p class="text-fg-2 flex items-baseline gap-2 text-sm font-semibold">
				<span class="heading text-accent tnum text-4xl">{inBlockCount(roster)}</span>
				{t({ locale: $localeStore, key: 'coach.status.block.now' })}
			</p>
		{/if}
	</header>

	{#if roster.length === 0}
		<div class="bg-bg-2 flex items-center gap-4 rounded-2xl p-4">
			<Tempo mood="sleep" size={64} />
			<p class="text-fg-2">{t({ locale: $localeStore, key: 'coach.roster.empty' })}</p>
		</div>
	{:else}
		<ul class="grid grid-cols-2 gap-3 sm:grid-cols-3">
			{#each roster as athlete, i (athlete.name)}
				{@const open = selected === athlete.name}
				{@const away = athlete.status === 'offline'}
				<li
					class={[
						'buddy press bg-bg-2 rounded-2xl border-2 [--press-depth:4px] [--press:var(--line)]',
						open ? 'border-accent col-span-full pb-4' : 'border-transparent'
					]}
					style="--i: {i}"
				>
					<button
						class="flex w-full cursor-pointer flex-col items-center gap-1 px-2 pt-2 pb-3 text-center"
						aria-pressed={open}
						onclick={() => onSelect(athlete.name)}
					>
						<span class={{ 'opacity-40': away }}>
							<Tempo color={athleteColorOf(athlete.name)} mood={MOOD[athlete.status]} size={64} />
						</span>
						<span class={['w-full truncate text-lg font-bold', { 'text-fg-2': away }]}>
							{athlete.name}
						</span>
						<LevelBadge level={levelAt(athlete.xp).level} size="sm" />
						<span class="heading tnum text-4xl">{athlete.lastIndex ?? MISSING_VALUE}</span>
						<span
							class={[
								'mt-1 rounded-lg px-2.5 py-1 text-xs font-semibold',
								athlete.status === 'block' ? 'bg-accent text-on-accent' : 'bg-bg-3 text-fg-2'
							]}
						>
							{statusTextOf({ athlete, locale: $localeStore })}
						</span>
						<span class="text-fg-2 text-xs">
							{t({
								locale: $localeStore,
								key: 'coach.roster.blocks',
								values: { n: athlete.blocks }
							})}
						</span>
					</button>
					{#if open && athlete.blocks > 0}
						<div class="details border-line mx-4 flex flex-col gap-2 border-t pt-3">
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
		</ul>
	{/if}
</section>

<style>
	/* The runners pop in one after the other; the details unfold from the card. */
	.buddy {
		animation: pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) backwards;
		animation-delay: calc(var(--i) * 80ms);
	}

	.details {
		animation: unfold 0.25s ease-out both;
		transform-origin: top;
	}

	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.6);
		}
	}

	@keyframes unfold {
		from {
			opacity: 0;
			transform: scaleY(0.6);
		}
	}
</style>
