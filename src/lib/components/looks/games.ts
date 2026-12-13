import { BASE_GAME_VIEWS } from '#lib/components/looks/base/games.js';
import { ESSENZIALE_GAME_VIEWS } from '#lib/components/looks/essenziale/games.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { GameViews } from '#lib/types/look.js';

/** The registry of the games views: one line per look that draws them. */
export const GAME_VIEWS = viewsOf<GameViews>({
	base: BASE_GAME_VIEWS,
	essenziale: ESSENZIALE_GAME_VIEWS
});
