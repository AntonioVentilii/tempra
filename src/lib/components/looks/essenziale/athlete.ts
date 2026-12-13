import AthleteHome from '#lib/components/looks/essenziale/AthleteHome.svelte';
import AthleteJoin from '#lib/components/looks/essenziale/AthleteJoin.svelte';
import Block from '#lib/components/looks/essenziale/Block.svelte';
import Summary from '#lib/components/looks/essenziale/Summary.svelte';
import type { AthleteViews } from '#lib/types/look.js';

/** Essenziale's views of the athlete screens (join, home, block, summary); the ones it leaves out are the default look's. */
export const ESSENZIALE_ATHLETE_VIEWS: Partial<AthleteViews> = {
	athleteJoin: AthleteJoin,
	athleteHome: AthleteHome,
	block: Block,
	summary: Summary
};
