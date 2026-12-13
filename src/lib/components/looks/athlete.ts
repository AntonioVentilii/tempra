import { BASE_ATHLETE_VIEWS } from '#lib/components/looks/base/athlete.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { AthleteViews } from '#lib/types/look.js';

/** The registry of the athlete views: one line per look that draws them. */
export const ATHLETE_VIEWS = viewsOf<AthleteViews>({ base: BASE_ATHLETE_VIEWS });
