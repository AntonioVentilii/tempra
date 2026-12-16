<script lang="ts">
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameStageProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { POINTS_PER_CORRECT } from '#lib/utils/scoring.utils.js';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';

	/*
	 * Sprint's game language, shared by the six games: the stimulus runs into a lane from the
	 * right with every trial; a right answer sends its points flying off, a run of them heats a
	 * combo from volt to amber to red; a wrong one flashes the lane red and shakes the stage.
	 * The answers are slanted blocks under the thumb.
	 */
	let { feedback, timer, stimulus, answers }: GameStageProps = $props();

	// The combo shows from two right answers in a row and heats up as the run grows.
	const COMBO_FROM = 2;
	const HEAT = [
		{ from: 6, tone: 'bg-bad' },
		{ from: 3, tone: 'bg-warn' },
		{ from: COMBO_FROM, tone: 'bg-accent' }
	] as const;
	const SHAKE: Keyframe[] = [
		{ transform: 'translateX(0)' },
		{ transform: 'translateX(-10px) rotate(-0.6deg)' },
		{ transform: 'translateX(9px) rotate(0.5deg)' },
		{ transform: 'translateX(-5px)' },
		{ transform: 'translateX(0)' }
	];

	let stage = $state<HTMLElement>();

	const heat = $derived(HEAT.find(({ from }) => (feedback?.run ?? 0) >= from)?.tone);

	// The shake runs on the element, so the stage never remounts; never under reduced motion.
	$effect(() => {
		if (feedback?.correct === false && !prefersReducedMotion.current) {
			stage?.animate(SHAKE, { duration: 300, easing: 'ease-out' });
		}
	});
</script>

<div bind:this={stage} class="flex w-full flex-1 flex-col gap-4">
	<div
		class="border-line relative flex min-h-[38dvh] flex-1 flex-col items-center justify-center gap-6 overflow-hidden border-y-2 border-dashed px-2 py-8"
	>
		<span class="heading text-fg-2 absolute top-2 left-3 text-2xl" aria-hidden="true">1</span>
		{#if nonNullish(heat) && nonNullish(feedback)}
			{#key feedback.run}
				<span
					class={[
						'heading text-on-accent combo absolute top-2 left-10 -skew-x-6 px-3 pt-1 text-2xl',
						heat
					]}
				>
					{t({ locale: $localeStore, key: 'session.run', values: { n: feedback.run } })}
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

		<!-- A new trial runs in from the right; the last one leaves at once, so one stimulus is on screen. -->
		{#key timer?.trialId}
			<div
				class="heading flex w-full justify-center text-center text-[clamp(4rem,22vw,7rem)] leading-none"
				in:fly={{ x: 220, duration: motionMs(190), easing: cubicOut }}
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
		<div class="grid h-[30dvh] grid-cols-2 gap-3 px-1">
			{@render answers()}
		</div>
	{/if}
</div>

<style>
	.combo {
		animation: slam 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes slam {
		from {
			scale: 1.8;
		}
	}

	/* The points fly up and fade; the reduced-motion rule of app.css leaves them still. */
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
