import { ESSENZIALE_GAME_VIEWS } from '#lib/components/looks/essenziale/games.js';
import { GIOCO_GAME_VIEWS } from '#lib/components/looks/gioco/games.js';
import { SPOGLIATOIO_GAME_VIEWS } from '#lib/components/looks/spogliatoio/games.js';
import { SPRINT_GAME_VIEWS } from '#lib/components/looks/sprint/games.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { GameViews } from '#lib/types/look.js';

/** The registry of the games views: one line per look that draws them. */
export const GAME_VIEWS = viewsOf<GameViews>({
	essenziale: ESSENZIALE_GAME_VIEWS,
	gioco: GIOCO_GAME_VIEWS,
	spogliatoio: SPOGLIATOIO_GAME_VIEWS,
	sprint: SPRINT_GAME_VIEWS
});
