import { DEFAULT_LOOK } from '#lib/constants/looks.constants.js';
import type { Difficulty, SquadConfig } from '#lib/types/config.js';

/**
 * Mirrors `public.default_squad_config()` in the Supabase migration, except `look`: the database
 * leaves it out, so a squad starts from whatever look is the app's default until its coach first
 * publishes; from then on it keeps the look published.
 */
export const DEFAULT_SQUAD_CONFIG: SquadConfig = {
	difficulty: 3,
	games: ['stroop', 'gonogo', 'nback', 'flanker', 'math', 'trail'],
	game_order: 'set',
	block_mode: 'time',
	block_duration_s: 90,
	rounds: 2,
	game_duration_s: 30,
	time_pressure: true,
	distractors: false,
	penalty_on_error: true,
	auto_adapt: false,
	message: '',
	look: DEFAULT_LOOK
};

export const BLOCK_DURATIONS_S = [60, 90, 120, 180, 240] as const;
export const GAME_DURATIONS_S = [20, 30, 45, 60] as const;
/** How many times each game can be played in a block by rounds. */
export const ROUNDS = [1, 2, 3, 4, 5] as const;

/** Seconds of block left under which no new game is started. */
export const BLOCK_TAIL_S = 3;
/** Shortest game slot worth starting when the block is nearly over. */
export const MIN_GAME_SLOT_S = 8;
/** Pause between games showing the next game's name and rule. */
export const INTERSTITIAL_MS = 1500;

export const SQUAD_CODE_LENGTH = 6;
/** The query parameters of a squad's code and of the key that opens it as its coach. */
export const CODE_PARAM = 'code';
export const KEY_PARAM = 'key';
/** The page a squad's link opens, and the query parameter that carries its token. */
export const INVITE_PATH = '/join';
export const INVITE_PARAM = 'invite';
/** Longest names the RPCs accept (the `length(...)` checks in the migrations). */
export const ATHLETE_NAME_MAX = 40;
export const SQUAD_NAME_MAX = 60;
/** Longest message a coach can publish to the squad. */
export const COACH_MESSAGE_MAX = 120;
/** Seconds left in a block from which the clock warns. */
export const BLOCK_ENDING_S = 10;
/** Latest blocks a roster sparkline draws. */
export const SPARKLINE_BLOCKS = 12;

/** Fallback polling interval when realtime is unavailable. */
export const CONFIG_POLL_MS = 20_000;
export const RESULTS_POLL_MS = 10_000;

/** Pick the value for a difficulty level out of a 5-entry ladder. */
export const ladder = <T>(values: readonly [T, T, T, T, T], difficulty: Difficulty): T =>
	values[difficulty - 1];

export const NBACK_N = [1, 1, 2, 2, 3] as const;
