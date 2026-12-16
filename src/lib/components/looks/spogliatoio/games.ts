import Arithmetic from '#lib/components/looks/common/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/common/games/Flanker.svelte';
import GoNoGo from '#lib/components/looks/common/games/GoNoGo.svelte';
import NBack from '#lib/components/looks/common/games/NBack.svelte';
import Stroop from '#lib/components/looks/common/games/Stroop.svelte';
import Trail from '#lib/components/looks/common/games/Trail.svelte';
import type { GameViews } from '#lib/types/look.js';

/** Spogliatoio's games: every one the shared view, drawn in its parts (`game-parts.ts`). */
export const SPOGLIATOIO_GAME_VIEWS: GameViews = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
