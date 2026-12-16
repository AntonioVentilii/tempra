import Arithmetic from '#lib/components/looks/common/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/essenziale/games/Flanker.svelte';
import GoNoGo from '#lib/components/looks/essenziale/games/GoNoGo.svelte';
import NBack from '#lib/components/looks/essenziale/games/NBack.svelte';
import Stroop from '#lib/components/looks/essenziale/games/Stroop.svelte';
import Trail from '#lib/components/looks/essenziale/games/Trail.svelte';
import type { GameViews } from '#lib/types/look.js';

/**
 * Essenziale's views of the six games: all of them, so it needs none of the default look's. The
 * arithmetic is the shared view in Essenziale's stage and zones; the others are its own (the Stroop
 * inks in their shade for chalk with the label in a corner, its own sizes and target elsewhere).
 */
export const ESSENZIALE_GAME_VIEWS: GameViews = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
