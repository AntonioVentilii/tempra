import type { ScreenViews } from '#lib/types/look.js';

/** Essenziale's athlete screens (PR "Essenziale athlete screens"); the rest keep the default look's. */
export const ESSENZIALE_ATHLETE: Partial<
	Pick<ScreenViews, 'athleteJoin' | 'athleteHome' | 'block' | 'summary'>
> = {};
