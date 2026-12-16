<script lang="ts">
	import Bib from '#lib/components/looks/sprint/ui/Bib.svelte';
	import Chip from '#lib/components/looks/sprint/ui/Chip.svelte';
	import Field from '#lib/components/looks/sprint/ui/Field.svelte';
	import GoButton from '#lib/components/looks/sprint/ui/GoButton.svelte';
	import LiveDot from '#lib/components/looks/sprint/ui/LiveDot.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHomeProps } from '#lib/types/look.js';
	import { blockInfo } from '#lib/utils/block-info.utils.js';
	import { MISSING_VALUE } from '#lib/utils/format.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { streakOf } from '#lib/utils/progress.utils.js';
	import { formatDuration, formatWhen } from '#lib/utils/time.utils.js';
	import { untrack } from 'svelte';
	import { backOut, cubicOut } from 'svelte/easing';
	import { fly, scale } from 'svelte/transition';

	/** The latest blocks listed under the start; the streak and the record count them all. */
	const LISTED_BLOCKS = 5;

	let {
		squad,
		name,
		realtimeLive,
		pending,
		history,
		progress,
		onRename,
		onStart,
		onLeave
	}: AthleteHomeProps = $props();

	let nameInput = $state(untrack(() => name));

	const streak = $derived(streakOf({ progress, now: new Date() }));
	const listed = $derived(history.slice(0, LISTED_BLOCKS));
	const latest = $derived(history[0]?.index);
	const link = $derived(
		realtimeLive
			? { text: 'text-accent', key: 'athlete.realtime.on' as const }
			: { text: 'text-warn', key: 'athlete.realtime.off' as const }
	);
</script>

<!-- Live on top, the coach's message running like a stadium scoreboard, the athlete as a race bib
     with the latest index as its number, streak and record, the parameters, then the volt start
     line; the name, latest blocks and squad below. -->
<div class="flex flex-1 flex-col gap-5 pb-6" data-tid="athlete-home">
	<p class="heading flex items-center justify-end gap-2 text-lg tracking-[.1em]">
		<LiveDot on={realtimeLive} />
		<span class={link.text}>{t({ locale: $localeStore, key: link.key })}</span>
	</p>

	{#if squad.config.message.length > 0}
		<div class="-mx-4 -skew-y-2 overflow-hidden border-y-2 border-black bg-black py-2.5">
			<p class="sr-only">{t({ locale: $localeStore, key: 'athlete.coach.message' })}</p>
			<p class="ticker heading text-accent text-2xl tracking-[.06em]" data-tid="coach-message">
				<!-- Twice in a row, so the run loops without a gap; screen readers get it once. -->
				<span>{squad.config.message} ▸&nbsp;</span><span aria-hidden="true">
					{squad.config.message} ▸&nbsp;
				</span>
			</p>
		</div>
	{/if}

	<div class="flex justify-center px-4 pt-2">
		<div
			class="w-full max-w-80"
			in:scale={{ start: 1.6, duration: motionMs(520), easing: backOut }}
		>
			<Bib band="Tempra · {squad.name}" class="-rotate-3">
				<p class="heading tnum text-[8.5rem] leading-[.95]">
					<span class="sr-only">{t({ locale: $localeStore, key: 'summary.index' })}:</span>
					{latest ?? MISSING_VALUE}
				</p>
				<p class="heading truncate px-6 text-3xl tracking-[.1em]" aria-hidden="true">
					{nameInput}
				</p>
			</Bib>
		</div>
	</div>

	{#if streak > 0 || nonNullish(progress.best)}
		<div class="heading flex flex-wrap justify-center gap-2.5 text-lg">
			{#if streak > 0}
				<span in:fly={{ x: -60, duration: motionMs(400), delay: motionMs(350), easing: cubicOut }}>
					<Chip>{t({ locale: $localeStore, key: 'progress.streak', values: { n: streak } })}</Chip>
				</span>
			{/if}
			{#if nonNullish(progress.best)}
				<span in:fly={{ x: 60, duration: motionMs(400), delay: motionMs(450), easing: cubicOut }}>
					<Chip>
						{t({ locale: $localeStore, key: 'progress.best' })}
						<b class="text-accent tnum text-2xl">{progress.best}</b>
					</Chip>
				</span>
			{/if}
		</div>
	{/if}

	<p
		class="flex flex-wrap items-center justify-center gap-2 text-sm font-semibold"
		data-tid="athlete-kpis"
	>
		<Chip>
			{t({ locale: $localeStore, key: 'athlete.difficulty' })}
			<b class="tnum text-accent" data-kpi-value>{squad.config.difficulty}</b>
		</Chip>
		<Chip><span class="tnum">{formatDuration(squad.config.block_duration_s)}</span></Chip>
		<Chip>
			{t({ locale: $localeStore, key: 'athlete.games' })}
			<b class="tnum text-accent">{squad.config.games.length}</b>
		</Chip>
		<InfoTip {...blockInfo({ squad, locale: $localeStore })} />
	</p>

	<div class="-mx-2 flex flex-col gap-2">
		<GoButton
			size="lg"
			label={t({ locale: $localeStore, key: 'session.go' })}
			detail={t({ locale: $localeStore, key: 'athlete.start' })}
			data-tid="start-block"
			onclick={() => onStart(nameInput)}
			disabled={nameInput.trim().length === 0}
		/>
		{#if pending > 0}
			<p class="text-warn text-center text-sm font-semibold">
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
			<ol class="flex flex-col">
				{#each listed as row (row.at)}
					<li class="border-line flex items-baseline gap-3 border-b py-2">
						<span class="text-fg-2 flex-1 text-sm">
							{formatWhen(row.at, LOCALE_TAG[$localeStore])}
						</span>
						<span class="heading tnum text-accent-2 text-3xl">{row.index}</span>
					</li>
				{/each}
			</ol>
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
	/* The message runs left forever; under reduced motion it stands and wraps, said once. */
	.ticker {
		display: inline-flex;
		white-space: nowrap;
		animation: marquee 14s linear infinite;
	}

	/* Each copy is at least as wide as the screen, so a short message still loops without a hole. */
	.ticker span {
		min-width: 100vw;
	}

	@keyframes marquee {
		to {
			translate: -50% 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ticker {
			display: block;
			white-space: normal;
			padding-inline: 1rem;
		}

		.ticker span {
			min-width: 0;
		}

		.ticker [aria-hidden='true'] {
			display: none;
		}
	}
</style>
