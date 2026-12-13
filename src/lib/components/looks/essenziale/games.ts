import Arithmetic from '#lib/components/looks/essenziale/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/essenziale/games/Flanker.svelte';
import GoNoGo from '#lib/components/looks/essenziale/games/GoNoGo.svelte';
import NBack from '#lib/components/looks/essenziale/games/NBack.svelte';
import Stroop from '#lib/components/looks/essenziale/games/Stroop.svelte';
import Trail from '#lib/components/looks/essenziale/games/Trail.svelte';
import type { GameViews } from '#lib/types/look.js';

/** Essenziale's views of the six games: all of them, so it needs none of the default look's. */
export const ESSENZIALE_GAME_VIEWS: Partial<GameViews> = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
