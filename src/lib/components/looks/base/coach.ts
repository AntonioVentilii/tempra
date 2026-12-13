import AthleteHistory from '#lib/components/looks/base/AthleteHistory.svelte';
import CoachStart from '#lib/components/looks/base/CoachStart.svelte';
import ConfigForm from '#lib/components/looks/base/ConfigForm.svelte';
import ResultsTable from '#lib/components/looks/base/ResultsTable.svelte';
import Roster from '#lib/components/looks/base/Roster.svelte';
import SquadCard from '#lib/components/looks/base/SquadCard.svelte';
import SquadDelete from '#lib/components/looks/base/SquadDelete.svelte';
import type { CoachViews } from '#lib/types/look.js';

export const BASE_COACH_VIEWS: CoachViews = {
	coachStart: CoachStart,
	squadCard: SquadCard,
	roster: Roster,
	athleteHistory: AthleteHistory,
	configForm: ConfigForm,
	resultsTable: ResultsTable,
	squadDelete: SquadDelete
};
