<script lang="ts">
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import type { Attachment } from 'svelte/attachments';
	import { prefersReducedMotion } from 'svelte/motion';

	// Only draws the time left: the deadline itself lives in the game model. In the look's accent,
	// never --cool, whose blue would read as a Stroop ink.
	interface Props {
		durationMs: number | undefined;
		trialId: number;
	}

	let { durationMs, trialId }: Props = $props();

	/** Under reduced motion the bar shortens in this many steps instead of sliding. */
	const STEPS = 10;

	// Full on the first frame, then empties over the time limit; a new trial draws a new bar.
	const drain =
		(ms: number): Attachment<HTMLElement> =>
		(bar) => {
			if (prefersReducedMotion.current) {
				let left = STEPS;
				const step = setInterval(() => {
					left = Math.max(0, left - 1);
					bar.style.transform = `scaleX(${left / STEPS})`;
				}, ms / STEPS);

				return () => clearInterval(step);
			}

			const frame = requestAnimationFrame(() => {
				bar.style.transition = `transform ${ms}ms linear`;
				bar.style.transform = 'scaleX(0)';
			});

			return () => cancelAnimationFrame(frame);
		};
</script>

{#if nonNullish(durationMs)}
	{#key trialId}
		<div class="w-full max-w-[420px]">
			<div class="bg-bg-3 h-1 w-full overflow-hidden rounded-sm" aria-hidden="true">
				<i
					class="bg-accent block h-full origin-left"
					data-tid="trial-timer"
					{@attach drain(durationMs)}
				></i>
			</div>
		</div>
	{/key}
{/if}
