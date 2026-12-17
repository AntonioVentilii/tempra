import { ESSENZIALE_GAME_PARTS } from '#lib/components/looks/essenziale/game-parts.js';
import { GIOCO_GAME_PARTS } from '#lib/components/looks/gioco/game-parts.js';
import { viewsOf } from '#lib/components/looks/index.js';
import { SPOGLIATOIO_GAME_PARTS } from '#lib/components/looks/spogliatoio/game-parts.js';
import { SPRINT_GAME_PARTS } from '#lib/components/looks/sprint/game-parts.js';
import type { GameParts } from '#lib/types/look.js';

/** The registry of the games' parts (stage and answer): the shared game views draw with these. */
export const GAME_PARTS = viewsOf<GameParts>({
	essenziale: ESSENZIALE_GAME_PARTS,
	gioco: GIOCO_GAME_PARTS,
	spogliatoio: SPOGLIATOIO_GAME_PARTS,
	sprint: SPRINT_GAME_PARTS
});
