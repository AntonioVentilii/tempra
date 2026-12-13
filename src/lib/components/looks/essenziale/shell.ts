import type { ScreenViews } from '#lib/types/look.js';

/** Essenziale's shell and pages (PR "Essenziale shell and pages"); the rest keep the default look's. */
export const ESSENZIALE_SHELL: Partial<
	Pick<ScreenViews, 'header' | 'footer' | 'landing' | 'privacy' | 'terms'>
> = {};
