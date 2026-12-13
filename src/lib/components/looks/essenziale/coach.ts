import AthleteHistory from '#lib/components/looks/essenziale/AthleteHistory.svelte';
import CoachStart from '#lib/components/looks/essenziale/CoachStart.svelte';
import ConfigForm from '#lib/components/looks/essenziale/ConfigForm.svelte';
import ResultsTable from '#lib/components/looks/essenziale/ResultsTable.svelte';
import Roster from '#lib/components/looks/essenziale/Roster.svelte';
import SquadCard from '#lib/components/looks/essenziale/SquadCard.svelte';
import SquadDelete from '#lib/components/looks/essenziale/SquadDelete.svelte';
import type { CoachViews } from '#lib/types/look.js';

/** Essenziale's views of the coach screens; the ones it leaves out are the default look's. */
export const ESSENZIALE_COACH_VIEWS: Partial<CoachViews> = {
	coachStart: CoachStart,
	squadCard: SquadCard,
	roster: Roster,
	athleteHistory: AthleteHistory,
	configForm: ConfigForm,
	resultsTable: ResultsTable,
	squadDelete: SquadDelete
};
