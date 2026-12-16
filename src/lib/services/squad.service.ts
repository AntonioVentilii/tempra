import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
import {
	anonymousSupabase,
	rpcRow,
	supabase,
	throwIfError
} from '#lib/services/supabase.service.js';
import type { CoachSession, MySquad, Squad, SquadConfig } from '#lib/types/config.js';
import type {
	AthleteProgress,
	AthleteTotals,
	OutgoingResult,
	ProgressRow,
	RemoteResult
} from '#lib/types/result.js';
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

	return config;
};

// Who acts on the squad: its key, or none for a squad the signed-in coach owns (the database asks
// the account then). A missing key goes as null, so the call keeps its signature.
const coachArgs = (session: CoachSession) => ({
	p_code: session.code,
	p_coach_key: session.coach_key ?? null
});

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

export const deleteSquad = async ({ session }: { session: CoachSession }): Promise<void> => {
	const { error } = await supabase().rpc('delete_squad', coachArgs(session));

	throwIfError(error);
};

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
