import AthleteHistory from '#lib/components/looks/base/AthleteHistory.svelte';
import AthleteHome from '#lib/components/looks/base/AthleteHome.svelte';
import AthleteJoin from '#lib/components/looks/base/AthleteJoin.svelte';
import Block from '#lib/components/looks/base/Block.svelte';
import CoachStart from '#lib/components/looks/base/CoachStart.svelte';
import ConfigForm from '#lib/components/looks/base/ConfigForm.svelte';
import Footer from '#lib/components/looks/base/Footer.svelte';
import Arithmetic from '#lib/components/looks/base/games/Arithmetic.svelte';
import Flanker from '#lib/components/looks/base/games/Flanker.svelte';
import GoNoGo from '#lib/components/looks/base/games/GoNoGo.svelte';
import NBack from '#lib/components/looks/base/games/NBack.svelte';
import Stroop from '#lib/components/looks/base/games/Stroop.svelte';
import Trail from '#lib/components/looks/base/games/Trail.svelte';
import Header from '#lib/components/looks/base/Header.svelte';
import Landing from '#lib/components/looks/base/Landing.svelte';
import Privacy from '#lib/components/looks/base/Privacy.svelte';
import ResultsTable from '#lib/components/looks/base/ResultsTable.svelte';
import Roster from '#lib/components/looks/base/Roster.svelte';
import SquadCard from '#lib/components/looks/base/SquadCard.svelte';
import SquadDelete from '#lib/components/looks/base/SquadDelete.svelte';
import Summary from '#lib/components/looks/base/Summary.svelte';
import Terms from '#lib/components/looks/base/Terms.svelte';
import type { LookViews } from '#lib/types/look.js';

/** The look Tempra had before looks existed: asphalt, volt, condensed italics, bibs. */
export const BASE_LOOK: LookViews = {
	screens: {
		header: Header,
		footer: Footer,
		landing: Landing,
		privacy: Privacy,
		terms: Terms,
		athleteJoin: AthleteJoin,
		athleteHome: AthleteHome,
		block: Block,
		summary: Summary,
		coachStart: CoachStart,
		squadCard: SquadCard,
		roster: Roster,
		athleteHistory: AthleteHistory,
		configForm: ConfigForm,
		resultsTable: ResultsTable,
		squadDelete: SquadDelete
	},
	games: {
		stroop: Stroop,
		gonogo: GoNoGo,
		nback: NBack,
		flanker: Flanker,
		math: Arithmetic,
		trail: Trail
	}
};
