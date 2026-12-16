import Arithmetic from '#lib/components/looks/common/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/common/games/Flanker.svelte';
import NBack from '#lib/components/looks/common/games/NBack.svelte';
import Stroop from '#lib/components/looks/common/games/Stroop.svelte';
import Trail from '#lib/components/looks/common/games/Trail.svelte';
import GoNoGo from '#lib/components/looks/spogliatoio/games/GoNoGo.svelte';
import type { GameViews } from '#lib/types/look.js';

/** Spogliatoio's games: the shared views in its parts (`game-parts.ts`), its own Go/No-Go disc. */
export const SPOGLIATOIO_GAME_VIEWS: GameViews = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
