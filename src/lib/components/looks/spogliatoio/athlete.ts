import AthleteHome from '#lib/components/looks/spogliatoio/AthleteHome.svelte';
import AthleteJoin from '#lib/components/looks/spogliatoio/AthleteJoin.svelte';
import Block from '#lib/components/looks/spogliatoio/Block.svelte';
import Summary from '#lib/components/looks/spogliatoio/Summary.svelte';
import type { AthleteViews } from '#lib/types/look.js';

/** Spogliatoio's athlete screens: the room as a chat, a block as the athlete's reply. */
export const SPOGLIATOIO_ATHLETE_VIEWS: Partial<AthleteViews> = {
	athleteJoin: AthleteJoin,
	athleteHome: AthleteHome,
	block: Block,
	summary: Summary
};
