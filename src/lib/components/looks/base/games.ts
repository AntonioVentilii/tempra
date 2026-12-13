import Arithmetic from '#lib/components/looks/base/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/base/games/Flanker.svelte';
import GoNoGo from '#lib/components/looks/base/games/GoNoGo.svelte';
import NBack from '#lib/components/looks/base/games/NBack.svelte';
import Stroop from '#lib/components/looks/base/games/Stroop.svelte';
import Trail from '#lib/components/looks/base/games/Trail.svelte';
import type { GameViews } from '#lib/types/look.js';

export const BASE_GAME_VIEWS: GameViews = {
	stroop: Stroop,
	gonogo: GoNoGo,
	nback: NBack,
	flanker: Flanker,
	math: Arithmetic,
	trail: Trail
};
