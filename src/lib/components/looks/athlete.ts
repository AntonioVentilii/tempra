import { ESSENZIALE_ATHLETE_VIEWS } from '#lib/components/looks/essenziale/athlete.js';
import { GIOCO_ATHLETE_VIEWS } from '#lib/components/looks/gioco/athlete.js';
import { SPOGLIATOIO_ATHLETE_VIEWS } from '#lib/components/looks/spogliatoio/athlete.js';
import { SPRINT_ATHLETE_VIEWS } from '#lib/components/looks/sprint/athlete.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { AthleteViews } from '#lib/types/look.js';

/** The registry of the athlete views: one line per look that draws them. */
export const ATHLETE_VIEWS = viewsOf<AthleteViews>({
	essenziale: ESSENZIALE_ATHLETE_VIEWS,
	gioco: GIOCO_ATHLETE_VIEWS,
	spogliatoio: SPOGLIATOIO_ATHLETE_VIEWS,
	sprint: SPRINT_ATHLETE_VIEWS
});
