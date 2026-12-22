import AthleteHistory from '#lib/components/looks/essenziale/AthleteHistory.svelte';
import AthleteProgram from '#lib/components/looks/essenziale/AthleteProgram.svelte';
import CoachStart from '#lib/components/looks/essenziale/CoachStart.svelte';
import MyAthletes from '#lib/components/looks/essenziale/MyAthletes.svelte';
import MySquads from '#lib/components/looks/essenziale/MySquads.svelte';
import ConfigForm from '#lib/components/looks/essenziale/ConfigForm.svelte';
import ResultsTable from '#lib/components/looks/essenziale/ResultsTable.svelte';
import Roster from '#lib/components/looks/essenziale/Roster.svelte';
import SquadCard from '#lib/components/looks/essenziale/SquadCard.svelte';
import SquadDelete from '#lib/components/looks/essenziale/SquadDelete.svelte';
import SquadInvites from '#lib/components/looks/essenziale/SquadInvites.svelte';
import SquadMembers from '#lib/components/looks/essenziale/SquadMembers.svelte';
import type { CoachViews } from '#lib/types/look.js';

/** Essenziale's views of the coach screens. */
export const ESSENZIALE_COACH_VIEWS: CoachViews = {
	coachStart: CoachStart,
	mySquads: MySquads,
	myAthletes: MyAthletes,
	squadCard: SquadCard,
	squadInvites: SquadInvites,
	squadMembers: SquadMembers,
	roster: Roster,
	athleteHistory: AthleteHistory,
	configForm: ConfigForm,
	athleteProgram: AthleteProgram,
	resultsTable: ResultsTable,
	squadDelete: SquadDelete
};
