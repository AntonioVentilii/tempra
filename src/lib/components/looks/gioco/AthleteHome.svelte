<script lang="ts">
	import Bubble from '#lib/components/looks/gioco/ui/Bubble.svelte';
	import Field from '#lib/components/looks/gioco/ui/Field.svelte';
	import LevelBar from '#lib/components/looks/gioco/ui/LevelBar.svelte';
	import Chip from '#lib/components/looks/gioco/ui/Chip.svelte';
	import Stars from '#lib/components/looks/gioco/ui/Stars.svelte';
	import Tempo from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHomeProps } from '#lib/types/look.js';
	import { blockInfo } from '#lib/utils/block-info.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { levelOf, personalBest, starsOf, streakDays } from '#lib/utils/progress.utils.js';
	import { formatDuration, formatWhen } from '#lib/utils/time.utils.js';
	import { untrack } from 'svelte';
	import { backOut } from 'svelte/easing';
	import { fly, scale } from 'svelte/transition';

	/** The latest blocks listed under the start; level and streak count them all. */
	const LISTED_BLOCKS = 5;

	let {
		squad,
		name,
		realtimeLive,
		pending,
		history,
		onRename,
		onStart,
		onLeave
	}: AthleteHomeProps = $props();

	let nameInput = $state(untrack(() => name));

	const level = $derived(levelOf(history));
	const streak = $derived(streakDays({ blocks: history, now: new Date() }));
	const best = $derived(personalBest(history));
	const listed = $derived(history.slice(0, LISTED_BLOCKS));
</script>

{#snippet flame()}
	<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" class="text-accent-2">
		<path
			d="M12 2 C13 7 18 9 18 15 A6 6 0 0 1 6 15 C6 11 9 10 9 6 C11 8 11 9 12 10 Z"
			fill="currentColor"
		/>
	</svg>
{/snippet}

<!-- Streak and live status on top, Tempo asking if you are ready, the coach's challenge, your
     level, then the big volt start; your name, latest blocks and squad below. -->
<div class="flex flex-1 flex-col gap-5 pb-6" data-tid="athlete-home">
	<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
		{#if streak > 0}
			<Chip>
				{@render flame()}
				{t({ locale: $localeStore, key: 'progress.streak', values: { n: streak } })}
			</Chip>
		{/if}
		<Chip class="ml-auto">
			<i class={['size-2 rounded-full', realtimeLive ? 'bg-ok' : 'bg-warn']}></i>
			{t({
				locale: $localeStore,
				key: realtimeLive ? 'athlete.realtime.on' : 'athlete.realtime.off'
			})}
		</Chip>
	</div>

	<div class="flex flex-col items-center gap-2">
		<Bubble tail="down">
			<h2 class="text-3xl">{t({ locale: $localeStore, key: 'athlete.ready' })}</h2>
		</Bubble>
		<Tempo mood="idle" size={140} />
	</div>

	<section
		class="bg-bg-2 border-line flex flex-col gap-3 rounded-2xl border p-4"
		in:fly={{ y: 30, duration: motionMs(500), easing: backOut }}
	>
		{#if squad.config.message.length > 0}
			<p class="flex items-start gap-2.5" data-tid="coach-message">
				<span
					class="bg-cool text-on-accent shrink-0 rounded-full px-2.5 py-1.5 text-xs font-bold tracking-[.14em] uppercase"
				>
					{t({ locale: $localeStore, key: 'athlete.coach.message' })}
				</span>
				<span class="bg-bg-3 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-lg font-semibold">
					«{squad.config.message}»
				</span>
			</p>
		{/if}
		<p class="flex flex-wrap items-center gap-2 text-sm font-semibold" data-tid="athlete-kpis">
			<span class="bg-bg-3 rounded-lg px-2.5 py-1">
				{t({ locale: $localeStore, key: 'athlete.difficulty' })}
				<b class="tnum" data-kpi-value>{squad.config.difficulty}</b>
			</span>
			<span class="bg-bg-3 tnum rounded-lg px-2.5 py-1">
				{formatDuration(squad.config.block_duration_s)}
			</span>
			<span class="bg-bg-3 rounded-lg px-2.5 py-1">
				{t({ locale: $localeStore, key: 'athlete.games' })}
				<b class="tnum">{squad.config.games.length}</b>
			</span>
			<InfoTip {...blockInfo({ squad, locale: $localeStore })} />
		</p>
	</section>

	<LevelBar at={level} />

	<div class="flex flex-col items-center gap-3 py-2">
		<button
			class="start bg-accent text-on-accent flex size-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-full disabled:cursor-default disabled:opacity-50"
			data-tid="start-block"
			onclick={() => onStart(nameInput)}
			disabled={nameInput.trim().length === 0}
			in:scale={{ start: 0.6, duration: motionMs(500), easing: backOut }}
		>
			<svg viewBox="0 0 40 40" width="44" height="44" aria-hidden="true" class="ml-1.5">
				<path
					d="M13 8 L33 20 L13 32 Z"
					fill="currentColor"
					stroke="currentColor"
					stroke-width="5"
					stroke-linejoin="round"
				/>
			</svg>
			<span class="heading max-w-28 text-base leading-none">
				{t({ locale: $localeStore, key: 'athlete.start' })}
			</span>
		</button>
		{#if nonNullish(best)}
			<p class="text-fg-2 text-sm font-semibold">
				{t({ locale: $localeStore, key: 'progress.best' })}:
				<b class="tnum text-fg">{best}</b>
			</p>
		{/if}
		{#if pending > 0}
			<p class="text-warn text-sm font-semibold">
				{t({ locale: $localeStore, key: 'athlete.outbox', values: { n: pending } })}
			</p>
		{/if}
	</div>

	<Field
		id="athlete-name"
		kind="name"
		label={t({ locale: $localeStore, key: 'join.name' })}
		bind:value={nameInput}
		onchange={() => onRename(nameInput)}
	/>

	{#if listed.length > 0}
		<section class="flex flex-col gap-2" data-tid="athlete-history">
			<h3 class="text-2xl">{t({ locale: $localeStore, key: 'athlete.history' })}</h3>
			<ul class="flex flex-col gap-2">
				{#each listed as row (row.at)}
					<li class="bg-bg-2 flex items-center gap-3 rounded-2xl px-4 py-2.5">
						<span class="text-fg-2 flex-1 text-sm">
							{formatWhen(row.at, LOCALE_TAG[$localeStore])}
						</span>
						<Stars n={starsOf(row.accuracy)} />
						<span class="heading tnum w-12 text-right text-2xl">{row.index}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<div class="text-fg-2 flex flex-wrap items-center justify-between gap-2 text-sm">
		<p>
			{squad.name} ·
			<span class="sr-only">{t({ locale: $localeStore, key: 'athlete.squad' })}</span>
			<span class="text-fg tnum font-semibold tracking-[.14em]" data-tid="squad-code">
				{squad.code}
			</span>
		</p>
		<button
			class="cursor-pointer py-2 underline underline-offset-4"
			data-tid="leave-squad"
			onclick={onLeave}
		>
			{t({ locale: $localeStore, key: 'join.leave' })}
		</button>
	</div>
</div>

<style>
	/* The start stands on its darker step and breathes: a soft volt ring swells around it,
	   drawn apart and moved only by scale and opacity, so the phone does not repaint it. */
	.start {
		position: relative;
		box-shadow: 0 6px 0 var(--press);
		transition: transform 0.1s;
	}

	.start::before {
		content: '';
		position: absolute;
		inset: -10px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--accent) 8%, transparent);
		z-index: -1;
		animation: breathe 2.4s ease-in-out infinite;
	}

	.start:active:enabled {
		transform: translateY(5px);
		box-shadow: 0 1px 0 var(--press);
	}

	@keyframes breathe {
		50% {
			transform: scale(1.08);
			opacity: 0.6;
		}
	}
</style>
