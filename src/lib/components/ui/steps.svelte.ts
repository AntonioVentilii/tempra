import { motionMs } from '#lib/utils/motion.utils.js';
import { onMount } from 'svelte';

/**
 * A screen that arrives one part at a time: `current` counts the parts shown, one more at each
 * time of `atMs` after mounting, all at once under reduced motion. Call it while the component
 * initialises; the timers stop with it.
 */
export const revealSteps = (atMs: readonly number[]): { readonly current: number } => {
	let current = $state(0);

	onMount(() => {
		const timers = atMs.map((at, i) => setTimeout(() => (current = i + 1), motionMs(at)));

		return () => timers.forEach(clearTimeout);
	});

	return {
		get current() {
			return current;
		}
	};
};
