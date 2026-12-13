import { prefersReducedMotion } from 'svelte/motion';

/** How long a motion lasts: `ms`, or nothing when the device asks for reduced motion. */
export const motionMs = (ms: number): number => (prefersReducedMotion.current ? 0 : ms);
