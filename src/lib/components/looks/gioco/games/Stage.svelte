<script lang="ts">
	import Tempo, { type Mood } from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import type { GameStageProps } from '#lib/types/look.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';

	/*
	 * Gioco's game language, shared by the six games: Tempo on a track over the game, running
	 * while you play, sprinting on a right answer and stumbling on a wrong one; the run of right
	 * answers beside him; the stimulus on a card, the per-trial line under it under time
	 * pressure; the answers as big pads under the thumb.
	 */
	let { feedback, timer, stimulus, answers }: GameStageProps = $props();

	// One right answer is a trial, two in a row start a run worth showing.
	const RUN_SHOWN_FROM = 2;

	// The answer whose stumble is over: a stumble is one move, then Tempo runs on. Its length is
	// tempo.css's, read from the end of the first cycle, so under reduced motion he holds the pose.
	let recovered = $state<number | undefined>();

	const mood = $derived<Mood>(
		isNullish(feedback) || recovered === feedback.id ? 'run' : feedback.correct ? 'happy' : 'oops'
	);
</script>

<div class="flex w-full flex-1 flex-col gap-3">
	<div class="relative h-20">
		<div class={['track', mood]} aria-hidden="true"></div>
		<div
			class="absolute bottom-[-6px] left-2"
			onanimationiteration={() => {
				if (mood === 'oops') {
					recovered = feedback?.id;
				}
			}}
		>
			<!-- A new Tempo per answer, so each one restarts his move. -->
			{#key feedback?.id}
				<Tempo {mood} size={76} />
			{/key}
		</div>
		{#if nonNullish(feedback) && feedback.run >= RUN_SHOWN_FROM}
			{#key feedback.run}
				<span
					class="heading bg-accent-2 text-on-accent pop absolute top-2 right-0 rounded-xl px-3 py-1 text-xl"
				>
					{t({ locale: $localeStore, key: 'session.run', values: { n: feedback.run } })}
				</span>
			{/key}
		{/if}
	</div>

	<div class="bg-bg-2 flex flex-1 flex-col items-center justify-center gap-5 rounded-3xl px-4 py-6">
		<div
			class="heading flex w-full justify-center text-center text-[clamp(3.75rem,19vw,6rem)] leading-none"
		>
			{@render stimulus()}
		</div>
		{#if nonNullish(timer)}
			<div class="flex w-48">
				<TrialTimer durationMs={timer.timerMs} trialId={timer.trialId} />
			</div>
		{/if}
	</div>

	{#if nonNullish(answers)}
		<div class="grid h-[34dvh] grid-cols-2 gap-3">
			{@render answers()}
		</div>
	{/if}
</div>

<style>
	/* The ground scrolls under Tempo and stops when he stumbles; the global reduced-motion rule of
	   app.css stills it, like Tempo. The dashes slide on the compositor: one dash wider than the
	   track, moved by one dash, so no frame repaints. */
	.track {
		--dash: 38px;
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-bottom: 2px solid var(--line);
	}

	.track::before {
		content: '';
		position: absolute;
		bottom: 0;
		left: 0;
		right: calc(-1 * var(--dash));
		height: 8px;
		background: repeating-linear-gradient(
			90deg,
			transparent 0 calc(var(--dash) - 4px),
			var(--line) calc(var(--dash) - 4px) var(--dash)
		);
		will-change: transform;
		animation: track 0.5s linear infinite;
	}

	.track.oops::before {
		animation-play-state: paused;
	}

	@keyframes track {
		to {
			transform: translateX(calc(-1 * var(--dash)));
		}
	}

	.pop {
		animation: pop 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes pop {
		from {
			transform: scale(0.3);
		}
	}
</style>
