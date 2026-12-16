import Arithmetic from '#lib/components/looks/spogliatoio/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/spogliatoio/games/Flanker.svelte';
import GoNoGo from '#lib/components/looks/spogliatoio/games/GoNoGo.svelte';
import NBack from '#lib/components/looks/spogliatoio/games/NBack.svelte';
import Stroop from '#lib/components/looks/spogliatoio/games/Stroop.svelte';
import Trail from '#lib/components/looks/spogliatoio/games/Trail.svelte';
import type { GameViews } from '#lib/types/look.js';

/** Spogliatoio's games: the stimulus as a big message, each answer marked by a reply bubble. */
export const SPOGLIATOIO_GAME_VIEWS: GameViews = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
