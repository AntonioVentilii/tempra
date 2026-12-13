import { ESSENZIALE_ATHLETE } from '#lib/components/looks/essenziale/athlete.js';
import { ESSENZIALE_COACH } from '#lib/components/looks/essenziale/coach.js';
import { ESSENZIALE_GAMES } from '#lib/components/looks/essenziale/games/index.js';
import { ESSENZIALE_SHELL } from '#lib/components/looks/essenziale/shell.js';
import type { PartialLookViews } from '#lib/types/look.js';

/**
 * Essenziale: one thing at a time, chalk ground, huge type. It lands in four parts, one file
 * each, so the PRs that draw them never touch the same lines: games, athlete screens, coach
 * screens, shell and pages. Until it is the default it shows only in the dev preview
 * (`?look=essenziale`).
 */
export const ESSENZIALE_LOOK: PartialLookViews = {
	screens: { ...ESSENZIALE_SHELL, ...ESSENZIALE_ATHLETE, ...ESSENZIALE_COACH },
	games: ESSENZIALE_GAMES
};
