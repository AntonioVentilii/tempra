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
 * What an athlete has done in all, over every block and never falling: the XP the blocks earned
 * (each its score), the best Tempra index, how many blocks. Rewards are built on it.
 */
export interface AthleteProgress {
	xp: number;
	/** `undefined` before the first block. */
	best: number | undefined;
	blocks: number;
}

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
}
