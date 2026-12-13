import { BASE_COACH_VIEWS } from '#lib/components/looks/base/coach.js';
import { ESSENZIALE_COACH_VIEWS } from '#lib/components/looks/essenziale/coach.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { CoachViews } from '#lib/types/look.js';

/** The registry of the coach views: one line per look that draws them. */
export const COACH_VIEWS = viewsOf<CoachViews>({
	base: BASE_COACH_VIEWS,
	essenziale: ESSENZIALE_COACH_VIEWS
});
