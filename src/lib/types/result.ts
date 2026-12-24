import type { Difficulty, GameKey } from '#lib/types/config.js';

export interface TrialOutcome {
	correct: boolean;
	rt_ms: number | null;
}

export interface GameStats {
	game: GameKey;
	correct: number;
	wrong: number;
	rts_ms: number[];
	score: number;
}

export interface BlockResult {
	at: string;
	athlete: string;
	difficulty: Difficulty;
	score: number;
	accuracy: number;
	mean_rt_ms: number | null;
	index: number;
	duration_ms: number;
	games: GameStats[];
}

/**
 * A block on its way to its squad: sent with the account of who was signed in when it was played,
 * and only while that account is still the one signed in; with no account, never with one.
 */
export interface OutgoingResult {
	code: string;
	result: BlockResult;
	/** The user id signed in when the block was played; absent: nobody was. */
	account?: string;
}

/**
 * What an athlete has done in all, over every block and never falling: the XP the blocks earned
 * (each its score), the best Tempra index, how many blocks, and the days in a row. Rewards are
 * built on it.
 */
export interface AthleteProgress {
	xp: number;
	/** `undefined` before the first block. */
	best: number | undefined;
	blocks: number;
	/** The latest day with a block on the athlete's calendar (`YYYY-MM-DD`); `undefined` before the first. */
	day: string | undefined;
	/** Days in a row with a block, up to `day`. */
	streak: number;
}

/** The signed-in person's progress as `my_progress` returns it. */
export type ProgressRow = Pick<AthleteProgress, 'xp' | 'blocks' | 'streak'> & {
	best: number | null;
	day: string | null;
};

/** One athlete's XP and block count over every result of a squad, as `athlete_totals` returns it. */
export type AthleteTotals = { athlete: string } & Pick<AthleteProgress, 'xp' | 'blocks'>;

/** Row shape of `public.results` as returned by `list_results`. */
export interface RemoteResult {
	id: string;
	code: string;
	athlete: string;
	game: string;
	difficulty: number;
	score: number;
	accuracy: number;
	mean_rt_ms: number | null;
	trials: number;
	duration_ms: number;
	params: { at?: string; index?: number; games?: GameKey[] };
	created_at: string;
	/** The account that sent it: the result is that person's then; none for a name in the squad. */
	user_id: string | null;
}
