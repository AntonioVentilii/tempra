import AthleteHome from '#lib/components/looks/gioco/AthleteHome.svelte';
import AthleteJoin from '#lib/components/looks/gioco/AthleteJoin.svelte';
import Block from '#lib/components/looks/gioco/Block.svelte';
import Summary from '#lib/components/looks/gioco/Summary.svelte';
import type { AthleteViews } from '#lib/types/look.js';

/** Gioco's views of the athlete screens (join, home, block, summary). */
export const GIOCO_ATHLETE_VIEWS: Partial<AthleteViews> = {
	athleteJoin: AthleteJoin,
	athleteHome: AthleteHome,
	block: Block,
	summary: Summary
};
