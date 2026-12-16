import Roster from '#lib/components/looks/sprint/Roster.svelte';
import SquadCard from '#lib/components/looks/sprint/SquadCard.svelte';
import type { CoachViews } from '#lib/types/look.js';

/** Sprint's views of the coach screens: the race board and the squad's bib; the forms, the history and the tables come from Essenziale. */
export const SPRINT_COACH_VIEWS: Partial<CoachViews> = {
	squadCard: SquadCard,
	roster: Roster
};
