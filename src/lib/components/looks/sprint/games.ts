import Arithmetic from '#lib/components/looks/sprint/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/sprint/games/Flanker.svelte';
import GoNoGo from '#lib/components/looks/sprint/games/GoNoGo.svelte';
import NBack from '#lib/components/looks/sprint/games/NBack.svelte';
import Stroop from '#lib/components/looks/sprint/games/Stroop.svelte';
import Trail from '#lib/components/looks/sprint/games/Trail.svelte';
import type { GameViews } from '#lib/types/look.js';

/** Sprint's views of the games, each trial running into a lane. */
export const SPRINT_GAME_VIEWS: GameViews = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
