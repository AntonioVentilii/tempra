import Arithmetic from '#lib/components/looks/gioco/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/gioco/games/Flanker.svelte';
import GoNoGo from '#lib/components/looks/gioco/games/GoNoGo.svelte';
import NBack from '#lib/components/looks/gioco/games/NBack.svelte';
import Stroop from '#lib/components/looks/gioco/games/Stroop.svelte';
import Trail from '#lib/components/looks/gioco/games/Trail.svelte';
import type { GameViews } from '#lib/types/look.js';

/** Gioco's views of the six games: all of them, Tempo running over each. */
export const GIOCO_GAME_VIEWS: GameViews = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
