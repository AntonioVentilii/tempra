import AthleteHome from '#lib/components/looks/base/AthleteHome.svelte';
import AthleteJoin from '#lib/components/looks/base/AthleteJoin.svelte';
import Block from '#lib/components/looks/base/Block.svelte';
import Summary from '#lib/components/looks/base/Summary.svelte';
import type { AthleteViews } from '#lib/types/look.js';

export const BASE_ATHLETE_VIEWS: AthleteViews = {
	athleteJoin: AthleteJoin,
	athleteHome: AthleteHome,
	block: Block,
	summary: Summary
};
