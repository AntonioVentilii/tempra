import type { Attachment } from 'svelte/attachments';
import { prefersReducedMotion } from 'svelte/motion';

/** How long a motion lasts: `ms`, or nothing when the device asks for reduced motion. */
export const motionMs = (ms: number): number => (prefersReducedMotion.current ? 0 : ms);

/**
 * Plays keyframes on the element it is attached to, once, and cancels them when it is detached.
 * Script animations escape the reduced-motion rule of app.css, so under reduced motion none plays.
 * A new attachment plays again: attach a fresh one per event (an answer, a shake).
 */
export const playMotion =
	(keyframes: Keyframe[], { ms, fill }: { ms: number; fill?: FillMode }): Attachment<HTMLElement> =>
	(element) => {
		const duration = motionMs(ms);

		if (duration === 0) {
			return;
		}

		const animation = element.animate(keyframes, { duration, fill, easing: 'ease' });

		return () => animation.cancel();
	};
