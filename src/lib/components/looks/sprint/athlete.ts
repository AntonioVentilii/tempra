import AthleteHome from '#lib/components/looks/sprint/AthleteHome.svelte';
import AthleteJoin from '#lib/components/looks/sprint/AthleteJoin.svelte';
import Block from '#lib/components/looks/sprint/Block.svelte';
import Summary from '#lib/components/looks/sprint/Summary.svelte';
import type { AthleteViews } from '#lib/types/look.js';

/** Sprint's views of the athlete screens (join, home, block, summary). */
export const SPRINT_ATHLETE_VIEWS: Partial<AthleteViews> = {
	athleteJoin: AthleteJoin,
	athleteHome: AthleteHome,
	block: Block,
	summary: Summary
};
