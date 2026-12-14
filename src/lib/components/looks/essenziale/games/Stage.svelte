<script lang="ts">
	import Dot from '#lib/components/looks/essenziale/ui/Dot.svelte';
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import type { TrialFeedback } from '#lib/types/game.js';
	import type { GameStageProps } from '#lib/types/look.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import type { Attachment } from 'svelte/attachments';

	/*
	 * Essenziale's game language, shared by the six games: the stimulus alone and
	 * huge, the per-trial line under it under time pressure, a dot for right or
	 * wrong, a shake on an error, the answers as full-bleed zones under the thumb.
	 */
	let { feedback, timer, stimulus, answers }: GameStageProps = $props();

	const SHAKE: Keyframe[] = [
		{ transform: 'translateX(0)' },
		{ transform: 'translateX(-8px)' },
		{ transform: 'translateX(8px)' },
		{ transform: 'translateX(0)' }
	];
	const SHAKE_MS = 280;
	const BLINK: Keyframe[] = [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }];
	const BLINK_MS = 700;

	// Script animations escape the reduced-motion rule of app.css: under reduced motion none
	// plays, so the dot stays shown. A new attachment per answer (`feedback` is a new object),
	// so two errors in a row shake twice.
	const play =
		(
			keyframes: Keyframe[],
			{ ms, fill }: { ms: number; fill?: FillMode }
		): Attachment<HTMLElement> =>
		(element) => {
			const duration = motionMs(ms);

			if (duration === 0) {
				return;
			}

			const animation = element.animate(keyframes, { duration, fill, easing: 'ease' });

			return () => animation.cancel();
		};

	const shakeOn = (last: TrialFeedback | undefined) =>
		last?.correct === false ? play(SHAKE, { ms: SHAKE_MS }) : undefined;

	// The dot shows, then fades and stays hidden until the next answer.
	const blinkOn = (last: TrialFeedback | undefined) =>
		nonNullish(last) ? play(BLINK, { ms: BLINK_MS, fill: 'forwards' }) : undefined;
</script>

<div class="flex w-full flex-1 flex-col">
	<div class="flex flex-1 flex-col items-center justify-center gap-6 py-6">
		<div
			class="font-display flex w-full justify-center text-center text-[clamp(4.5rem,24vw,7.5rem)] leading-none font-extrabold uppercase"
			{@attach shakeOn(feedback)}
		>
			{@render stimulus()}
		</div>
		{#if nonNullish(timer)}
			<!-- Ink black, not the blue of --cool (TrialTimer's fill), which would read as a Stroop colour. -->
			<div class="flex w-44 [--cool:var(--fg)]">
				<TrialTimer durationMs={timer.timerMs} trialId={timer.trialId} />
			</div>
		{/if}
		<div class="flex h-4 items-center" {@attach blinkOn(feedback)}>
			{#if nonNullish(feedback)}
				<Dot tone={feedback.correct ? 'ok' : 'bad'} />
			{/if}
		</div>
	</div>
	{#if nonNullish(answers)}
		<div class="grid h-[40dvh] grid-cols-2 gap-[3px]">
			{@render answers()}
		</div>
	{/if}
</div>
