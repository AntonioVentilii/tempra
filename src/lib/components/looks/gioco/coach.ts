import Roster from '#lib/components/looks/gioco/Roster.svelte';
import SquadCard from '#lib/components/looks/gioco/SquadCard.svelte';
import type { CoachViews } from '#lib/types/look.js';

/** Gioco's views of the coach screens; the forms, the history and the tables come from Essenziale. */
export const GIOCO_COACH_VIEWS: Partial<CoachViews> = {
	squadCard: SquadCard,
	roster: Roster
};
