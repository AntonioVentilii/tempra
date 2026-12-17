import AthleteHistory from '#lib/components/looks/spogliatoio/AthleteHistory.svelte';
import ConfigForm from '#lib/components/looks/spogliatoio/ConfigForm.svelte';
import ResultsTable from '#lib/components/looks/spogliatoio/ResultsTable.svelte';
import Roster from '#lib/components/looks/spogliatoio/Roster.svelte';
import SquadCard from '#lib/components/looks/spogliatoio/SquadCard.svelte';
import type { CoachViews } from '#lib/types/look.js';

/**
 * Spogliatoio's coach screens: the squad's room, its avatars, the instruction as a message, results
 * arriving as messages. Starting a squad, its links and members, and deleting it come from Essenziale.
 */
export const SPOGLIATOIO_COACH_VIEWS: Partial<CoachViews> = {
	squadCard: SquadCard,
	roster: Roster,
	athleteHistory: AthleteHistory,
	configForm: ConfigForm,
	resultsTable: ResultsTable
};
