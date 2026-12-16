import { ESSENZIALE_COACH_VIEWS } from '#lib/components/looks/essenziale/coach.js';
import { GIOCO_COACH_VIEWS } from '#lib/components/looks/gioco/coach.js';
import { SPOGLIATOIO_COACH_VIEWS } from '#lib/components/looks/spogliatoio/coach.js';
import { SPRINT_COACH_VIEWS } from '#lib/components/looks/sprint/coach.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { CoachViews } from '#lib/types/look.js';

/** The registry of the coach views: one line per look that draws them. */
export const COACH_VIEWS = viewsOf<CoachViews>({
	essenziale: ESSENZIALE_COACH_VIEWS,
	gioco: GIOCO_COACH_VIEWS,
	spogliatoio: SPOGLIATOIO_COACH_VIEWS,
	sprint: SPRINT_COACH_VIEWS
});
