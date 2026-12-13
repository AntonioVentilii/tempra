import type { ScreenViews } from '#lib/types/look.js';

/** Essenziale's coach screens (PR "Essenziale coach screens"); the rest keep the default look's. */
export const ESSENZIALE_COACH: Partial<
	Pick<
		ScreenViews,
		| 'coachStart'
		| 'squadCard'
		| 'roster'
		| 'athleteHistory'
		| 'configForm'
		| 'resultsTable'
		| 'squadDelete'
	>
> = {};
