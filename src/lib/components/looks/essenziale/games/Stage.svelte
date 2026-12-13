<script lang="ts">
	import type { TrialFeedback } from '#lib/components/looks/essenziale/games/feedback.svelte.js';
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { prefersReducedMotion } from 'svelte/motion';

	/*
	 * Essenziale's game language, shared by the six games: the stimulus alone and
	 * huge, the per-trial line under it under time pressure, a dot for right or
	 * wrong, a shake on an error, the answers as full-bleed zones under the thumb.
	 */
	interface Props {
		feedback: TrialFeedback | undefined;
		/** A trial loop's per-trial time, drawn as the line under the stimulus. */
		timer?: { timerMs: number | undefined; trialId: number };
		stimulus: Snippet;
		/** Two or four `Zone`s, two per row. */
		answers?: Snippet;
	}

	let { feedback, timer, stimulus, answers }: Props = $props();

	const SHAKE: Keyframe[] = [
		{ transform: 'translateX(0)' },
		{ transform: 'translateX(-8px)' },
		{ transform: 'translateX(8px)' },
		{ transform: 'translateX(0)' }
	];
	const SHAKE_MS = 280;
	const BLINK: Keyframe[] = [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }];
	const BLINK_MS = 700;

	// Script animations escape the reduced-motion rule of app.css, so each one asks first.
	// A new attachment per answer (`feedback` is a new object), so two errors in a row shake twice.
	const play =
		(keyframes: Keyframe[], options: KeyframeAnimationOptions): Attachment<HTMLElement> =>
		(element) => {
			if (prefersReducedMotion.current) {
				return;
			}

			const animation = element.animate(keyframes, { easing: 'ease', ...options });

			return () => animation.cancel();
		};

	const shakeOn = (last: TrialFeedback | undefined) =>
		last?.correct === false ? play(SHAKE, { duration: SHAKE_MS }) : undefined;

	// The dot shows, then fades and stays hidden; with reduced motion it stays.
	const blinkOn = (last: TrialFeedback | undefined) =>
		nonNullish(last) ? play(BLINK, { duration: BLINK_MS, fill: 'forwards' }) : undefined;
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
		<div class="flex h-4 items-center" aria-hidden="true">
			{#if nonNullish(feedback)}
				<span
					class="block size-3.5 rounded-full {feedback.correct ? 'bg-ok' : 'bg-bad'}"
					{@attach blinkOn(feedback)}
				></span>
			{/if}
		</div>
	</div>
	{#if nonNullish(answers)}
		<div class="grid h-[40dvh] grid-cols-2 gap-[3px]">
			{@render answers()}
		</div>
	{/if}
</div>
