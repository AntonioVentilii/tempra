<script lang="ts">
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { TrialFeedback } from '#lib/types/game.js';
	import type { GameStageProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { playMotion } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { RUN_SHOWN_FROM } from '#lib/utils/progress.utils.js';
	import { POINTS_PER_CORRECT } from '#lib/utils/scoring.utils.js';

	/*
	 * Sprint's game language, shared by the six games: in a choice game the stimulus runs into a
	 * lane from the right with every trial (Go/No-Go's target only changes colour, and a Trail grid
	 * stays while it is tapped, so those run in once); a right answer sends its points flying off, a run of them heats a
	 * combo from volt to amber to red; a wrong one flashes the lane red and shakes it. The answers
	 * are slanted blocks under the thumb that run up into place when the game starts.
	 */
	let { feedback, timer, stimulus, answers }: GameStageProps = $props();

	// The combo heats up as the run grows.
	const HEAT = [
		{ from: 6, tone: 'bg-bad' },
		{ from: 3, tone: 'bg-warn' },
		{ from: RUN_SHOWN_FROM, tone: 'bg-accent' }
	] as const;
	const SHAKE: Keyframe[] = [
		{ transform: 'translateX(0)' },
		{ transform: 'translateX(-10px) rotate(-0.6deg)' },
		{ transform: 'translateX(9px) rotate(0.5deg)' },
		{ transform: 'translateX(-5px)' },
		{ transform: 'translateX(0)' }
	];
	const SHAKE_MS = 300;

	const combo = $derived.by(() => {
		const tone = HEAT.find(({ from }) => (feedback?.run ?? 0) >= from)?.tone;

		return nonNullish(feedback) && nonNullish(tone) ? { run: feedback.run, tone } : undefined;
	});

	// A new attachment per answer (`feedback` is a new object), so two misses in a row shake twice.
	const shakeOn = (last: TrialFeedback | undefined) =>
		last?.correct === false ? playMotion(SHAKE, { ms: SHAKE_MS }) : undefined;
</script>

<div class="flex w-full flex-1 flex-col gap-4">
	<div
		class="border-line relative flex min-h-[38dvh] flex-1 flex-col items-center justify-center gap-6 overflow-hidden border-y-2 border-dashed px-2 py-8"
		{@attach shakeOn(feedback)}
	>
		<!-- The lane's painted number, as on a track. -->
		<span class="heading text-fg-2 absolute top-2 left-3 text-2xl" aria-hidden="true">1</span>
		{#if nonNullish(combo)}
			{#key combo.run}
				<span
					class={[
						'heading text-on-accent combo absolute top-2 left-10 -skew-x-6 px-3 pt-1 text-2xl',
						combo.tone
					]}
				>
					{t({ locale: $localeStore, key: 'session.run', values: { n: combo.run } })}
				</span>
			{/key}
		{/if}
		{#if nonNullish(feedback)}
			{#key feedback.id}
				{#if feedback.correct}
					<span
						class="heading text-accent float tnum absolute top-2 right-4 text-5xl"
						aria-hidden="true"
					>
						+{POINTS_PER_CORRECT}
					</span>
				{:else}
					<span class="flash bg-bad/20 pointer-events-none absolute inset-0" aria-hidden="true"
					></span>
				{/if}
			{/key}
		{/if}

		<!-- A choice game's new trial runs in from the right (keyed on its trial); the last one leaves at
		     once, so one stimulus is on screen. -->
		{#key timer?.trialId}
			<div
				class="heading run-in flex w-full justify-center text-center text-[clamp(4rem,22vw,7rem)] leading-none"
			>
				{@render stimulus()}
			</div>
		{/key}
		{#if nonNullish(timer)}
			<div class="flex w-2/3">
				<TrialTimer durationMs={timer.timerMs} trialId={timer.trialId} />
			</div>
		{/if}
	</div>

	{#if nonNullish(answers)}
		<div class="pads-in grid h-[30dvh] grid-cols-2 gap-3 px-1">
			{@render answers()}
		</div>
	{/if}
</div>

<!-- Every motion but the shake (`playMotion` stills that one) and the time bar (`TrialTimer` moves it
     in steps) is CSS, so the reduced-motion rule of app.css stills it: the points then
     stay put until the next answer, and the red flash stays as a tint. -->
<style>
	.run-in {
		animation: run-in 0.19s cubic-bezier(0.33, 1, 0.68, 1);
	}

	@keyframes run-in {
		from {
			translate: 220px 0;
			opacity: 0;
		}
	}

	.pads-in {
		animation: pads-in 0.35s cubic-bezier(0.2, 1.4, 0.4, 1) backwards;
	}

	@keyframes pads-in {
		from {
			translate: 0 40px;
			opacity: 0;
		}
	}

	.combo {
		animation: slam 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes slam {
		from {
			scale: 1.8;
		}
	}

	.float {
		animation: rise 0.6s ease-out forwards;
	}

	@keyframes rise {
		to {
			translate: 0 -32px;
			opacity: 0;
		}
	}

	.flash {
		animation: flash 0.3s ease-out forwards;
	}

	@keyframes flash {
		to {
			opacity: 0;
		}
	}
</style>
