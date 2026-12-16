<script lang="ts">
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameStageProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { RUN_SHOWN_FROM } from '#lib/utils/progress.utils.js';

	/*
	 * Spogliatoio's game language, shared by the six games: the stimulus on a card like a big
	 * message, the per-trial line under it under time pressure, each answer marked by a small reply
	 * bubble (volt when right, red when wrong), the run of right answers as a volt pill, and the
	 * answers as large rounded pads under the thumb.
	 */
	let { feedback, timer, stimulus, answers }: GameStageProps = $props();
</script>

<div class="flex w-full flex-1 flex-col gap-2.5">
	<!-- Said to a screen reader at each answer: right or wrong, and the run once it shows. -->
	<p class="sr-only" aria-live="polite">
		{#if nonNullish(feedback)}
			{#key feedback.id}
				<span>
					{t({ locale: $localeStore, key: feedback.correct ? 'session.right' : 'session.wrong' })}
					{#if feedback.run >= RUN_SHOWN_FROM}
						{t({ locale: $localeStore, key: 'session.run', values: { n: feedback.run } })}
					{/if}
				</span>
			{/key}
		{/if}
	</p>

	<!-- The run on the left, the mark of the last answer on the right, over the card: drawn only,
	     the line above says them. -->
	<div class="flex h-9 items-center justify-between" aria-hidden="true">
		{#if nonNullish(feedback) && feedback.run >= RUN_SHOWN_FROM}
			{#key feedback.run}
				<span class="pop heading bg-accent text-on-accent rounded-full px-3 py-1 text-lg">
					{t({ locale: $localeStore, key: 'session.run', values: { n: feedback.run } })}
				</span>
			{/key}
		{/if}
		{#if nonNullish(feedback)}
			{#key feedback.id}
				<span
					class={[
						'pop text-on-accent ml-auto grid size-9 place-items-center rounded-[18px_18px_4px_18px] text-lg font-bold',
						feedback.correct ? 'bg-accent' : 'bg-bad'
					]}
				>
					{feedback.correct ? '✓' : '✗'}
				</span>
			{/key}
		{/if}
	</div>

	<div
		class={[
			'bg-bg-2 flex flex-1 flex-col items-center justify-center gap-5 rounded-[28px] px-4 py-6',
			{ 'max-h-[300px]': nonNullish(answers) }
		]}
	>
		<div
			class="heading flex w-full justify-center text-center text-[clamp(3.75rem,20vw,6.25rem)] leading-none"
		>
			{@render stimulus()}
		</div>
		{#if nonNullish(timer)}
			<div class="flex w-1/2">
				<TrialTimer durationMs={timer.timerMs} trialId={timer.trialId} />
			</div>
		{/if}
	</div>

	{#if nonNullish(answers)}
		<div class="grid h-[36dvh] grid-cols-2 gap-2.5">
			{@render answers()}
		</div>
	{/if}
</div>

<style>
	.pop {
		animation: pop 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes pop {
		from {
			transform: scale(0.4);
		}
	}
</style>
