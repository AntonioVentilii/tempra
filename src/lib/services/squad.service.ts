import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
import {
	anonymousSupabase,
	rpcRow,
	supabase,
	throwIfError
} from '#lib/services/supabase.service.js';
import type {
	CoachSession,
	InviteAnswer,
	MyCoach,
	MySquad,
	Squad,
	SquadConfig,
	SquadInvite,
	SquadPeople,
	SquadRole
} from '#lib/types/config.js';
import type {
	AthleteProgress,
	AthleteTotals,
	OutgoingResult,
	ProgressRow,
	RemoteResult
} from '#lib/types/result.js';
import { shownQuestion } from '#lib/utils/account.utils.js';
import { knownProgram } from '#lib/utils/config.utils.js';
import { knownLook } from '#lib/utils/look.utils.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { NO_PROGRESS } from '#lib/utils/progress.utils.js';
import { localDayOf } from '#lib/utils/time.utils.js';

const normaliseConfig = (raw: unknown): SquadConfig => {
	const config: SquadConfig = {
		...DEFAULT_SQUAD_CONFIG,
		...(typeof raw === 'object' && raw !== null ? (raw as Partial<SquadConfig>) : {}) // eslint-disable-line no-restricted-syntax
	};

	// A look this version does not know (retired, or newer than the app) starts from the default.
	config.look = knownLook(config.look) ?? DEFAULT_SQUAD_CONFIG.look;

	return { ...config, ...knownProgram(config) };
};

// Who acts on the squad: its key, or none for a squad the signed-in coach owns (the database asks
// the account then). A missing key goes as null, so the call keeps its signature.
const coachArgs = (session: CoachSession) => ({
	p_code: session.code,
	p_coach_key: session.coach_key ?? null
});

// A coach function that answers nothing: who acts, its own arguments, its failure thrown.
const coachCall = async ({
	fn,
	session,
	args
}: {
	fn: string;
	session: CoachSession;
	args: Record<string, unknown>;
}): Promise<void> =>
	throwIfError((await supabase().rpc(fn, { ...coachArgs(session), ...args })).error);

export const createSquad = async ({ name }: { name: string }): Promise<CoachSession> => {
	const { code, coach_key } = await rpcRow<{ code: string; coach_key: string }>('create_squad', {
		p_name: name
	});

	return { code, coach_key, name };
};

/** A squad owned by the signed-in coach: no key to keep, the account opens it. */
export const createMySquad = async ({ name }: { name: string }): Promise<CoachSession> => {
	const { code } = await rpcRow<{ code: string }>('create_my_squad', { p_name: name });

	return { code, name };
};

/** Every squad the signed-in person belongs to, with their role, the latest joined first. */
export const listMySquads = async (): Promise<MySquad[]> => {
	const { data, error } = await supabase().rpc('my_squads');

	throwIfError(error);

	return (data ?? []) as MySquad[];
};

export const getSquad = async ({ code }: { code: string }): Promise<Squad | undefined> => {
	const { data, error } = await supabase().rpc('get_squad', { p_code: code });

	throwIfError(error);

	if (isNullish(data) || data.length === 0) {
		return;
	}

	const row = data[0] as { code: string; name: string; config: unknown; updated_at: string };

	return {
		code: row.code,
		name: row.name,
		config: normaliseConfig(row.config),
		updated_at: row.updated_at
	};
};

export const updateSquadConfig = async ({
	session,
	config
}: {
	session: CoachSession;
	config: SquadConfig;
}): Promise<{ config: SquadConfig; updated_at: string }> => {
	const row = await rpcRow<{ config: unknown; updated_at: string }>('update_squad_config', {
		...coachArgs(session),
		p_config: config
	});

	return { config: normaliseConfig(row.config), updated_at: row.updated_at };
};

export const submitResult = async ({ code, result, account }: OutgoingResult): Promise<void> => {
	const trials = result.games.reduce((s, g) => s + g.correct + g.wrong, 0);
	// The server counts the block for whoever's token comes with it: none when nobody played signed in.
	const client = isNullish(account) ? anonymousSupabase() : supabase();
	const { error } = await client.rpc('submit_result', {
		p_code: code,
		p_athlete: result.athlete,
		p_game: 'block',
		p_difficulty: result.difficulty,
		p_score: result.score,
		p_accuracy: Number(result.accuracy.toFixed(4)),
		p_mean_rt_ms: result.mean_rt_ms,
		p_trials: trials,
		p_duration_ms: result.duration_ms,
		p_params: {
			// The device's time of the block: a second send of the same result is stored once.
			at: result.at,
			// The day on the athlete's calendar, which their streak counts.
			day: localDayOf(new Date(result.at)),
			index: result.index,
			games: result.games.map((g) => g.game),
			per_game: result.games.map(({ game, correct, wrong, score }) => ({
				game,
				correct,
				wrong,
				score
			}))
		}
	});

	throwIfError(error);
};

export const deleteAthleteResults = async ({
	session,
	athlete
}: {
	session: CoachSession;
	athlete: string;
}): Promise<number> => {
	const { data, error } = await supabase().rpc('delete_athlete_results', {
		...coachArgs(session),
		p_athlete: athlete
	});

	throwIfError(error);

	return (data ?? 0) as number;
};

export const deleteSquad = ({ session }: { session: CoachSession }) =>
	coachCall({ fn: 'delete_squad', session, args: {} });

export const listResults = async ({
	session,
	limit = 100
}: {
	session: CoachSession;
	limit?: number;
}): Promise<RemoteResult[]> => {
	const { data, error } = await supabase().rpc('list_results', {
		...coachArgs(session),
		p_limit: limit
	});

	throwIfError(error);

	return (data ?? []) as RemoteResult[];
};

/** Every athlete's progress over all the squad's results, not only the latest `list_results` rows. */
export const listAthleteTotals = async ({
	session
}: {
	session: CoachSession;
}): Promise<AthleteTotals[]> => {
	const { data, error } = await supabase().rpc('athlete_totals', coachArgs(session));

	throwIfError(error);

	return (data ?? []) as AthleteTotals[];
};

/** The signed-in person's progress over every squad they played in; none before their first block. */
export const getMyProgress = async (): Promise<AthleteProgress> => {
	const { data, error } = await supabase().rpc('my_progress');

	throwIfError(error);

	const row = (data as ProgressRow[] | null)?.at(0);

	return isNullish(row)
		? NO_PROGRESS
		: { ...row, best: row.best ?? undefined, day: row.day ?? undefined };
};
/** What a squad's link opens, or `undefined` for one revoked, used or never made. */
export const getInvite = async ({ token }: { token: string }): Promise<SquadInvite | undefined> => {
	const { data, error } = await supabase().rpc('invite_squad', { p_token: token });

	throwIfError(error);

	return (data as SquadInvite[] | null)?.at(0);
};

/**
 * Signed in with a profile: into the squad by its link, or waiting when the coach has no seat left.
 * An athlete answers whether the coach also sees their earlier results; a coach's link asks nothing.
 */
export const joinByInvite = ({
	token,
	sharesHistory
}: {
	token: string;
	sharesHistory?: boolean;
}): Promise<InviteAnswer> =>
	rpcRow<InviteAnswer>('join_squad', {
		p_token: token,
		p_shares_history: sharesHistory ?? null,
		p_shown: shownQuestion('invite.history')
	});

/** The signed-in athlete's coach, and the one they wait for if any: none, one or both. */
export const listMyCoach = async (): Promise<MyCoach[]> => {
	const { data, error } = await supabase().rpc('my_coach');

	throwIfError(error);

	return (data ?? []) as MyCoach[];
};

/** The athlete's answer about earlier results, changed from their profile. */
export const shareHistory = async ({ share }: { share: boolean }): Promise<void> =>
	throwIfError(
		(
			await supabase().rpc('share_history', {
				p_share: share,
				p_shown: shownQuestion('account.coach.history')
			})
		).error
	);

/** The athlete leaves their coach; a wait for another stays. */
export const leaveCoach = async (): Promise<void> =>
	throwIfError((await supabase().rpc('leave_coach')).error);

/** The athlete stops waiting for a coach's seat; the coach they have stays. */
export const stopWaiting = async (): Promise<void> =>
	throwIfError((await supabase().rpc('stop_waiting')).error);

/** Who is in the squad and who asks to be, with the seats and the live links. */
export const getSquadPeople = async ({
	session
}: {
	session: CoachSession;
}): Promise<SquadPeople> => {
	const { data, error } = await supabase().rpc('squad_people', coachArgs(session));

	throwIfError(error);

	const people = data as Partial<SquadPeople> & Omit<SquadPeople, 'invitable' | 'left'>;

	// A database not yet migrated sends none of the newer lists: they are empty then, and nothing breaks.
	return { ...people, invitable: people.invitable ?? [], left: people.left ?? [] };
};

interface InviteParams {
	session: CoachSession;
	role: SquadRole;
}

/** The live link of a role: the one there is, or a new one. */
export const createSquadInvite = ({ session, role }: InviteParams) =>
	coachCall({ fn: 'create_squad_invite', session, args: { p_role: role } });

/** The link of a role stops working. */
export const revokeSquadInvite = ({ session, role }: InviteParams) =>
	coachCall({ fn: 'revoke_squad_invite', session, args: { p_role: role } });

interface PersonParams {
	session: CoachSession;
	userId: string;
}

/** Lets a request in; the database refuses it while the squad is full. */
export const acceptJoinRequest = ({ session, userId }: PersonParams) =>
	coachCall({ fn: 'accept_join_request', session, args: { p_user: userId } });

export const declineJoinRequest = ({ session, userId }: PersonParams) =>
	coachCall({ fn: 'decline_join_request', session, args: { p_user: userId } });

/** Takes a member out of the squad; their results stay until a coach deletes them. */
export const removeSquadMember = ({ session, userId }: PersonParams) =>
	coachCall({ fn: 'remove_squad_member', session, args: { p_user: userId } });
