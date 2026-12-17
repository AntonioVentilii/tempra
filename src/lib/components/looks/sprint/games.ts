import Arithmetic from '#lib/components/looks/common/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/common/games/Flanker.svelte';
import NBack from '#lib/components/looks/common/games/NBack.svelte';
import Stroop from '#lib/components/looks/common/games/Stroop.svelte';
import Trail from '#lib/components/looks/common/games/Trail.svelte';
import GoNoGo from '#lib/components/looks/sprint/games/GoNoGo.svelte';
import type { GameViews } from '#lib/types/look.js';

/** Sprint's views of the games: the shared views in its lane and slanted pads, its own Go/No-Go block. */
export const SPRINT_GAME_VIEWS: GameViews = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
