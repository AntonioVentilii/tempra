import type { LookId } from '#lib/types/look.js';

export const GAME_KEYS = ['stroop', 'gonogo', 'nback', 'flanker', 'math', 'trail'] as const;

export type GameKey = (typeof GAME_KEYS)[number];

export type Difficulty = 1 | 2 | 3 | 4 | 5;

/**
 * The parameters a coach controls remotely. Stored as JSON in
 * `squad_config.config` and pushed to athletes over realtime.
 */
export interface SquadConfig {
	difficulty: Difficulty;
	games: GameKey[];
	block_duration_s: number;
	game_duration_s: number;
	time_pressure: boolean;
	distractors: boolean;
	penalty_on_error: boolean;
	auto_adapt: boolean;
	message: string;
	/** The look the squad's athletes start from until they pick their own. */
	look: LookId;
}

/** The on/off parameters: every boolean field of the config. */
export type ConfigSwitch = {
	[K in keyof SquadConfig]: SquadConfig[K] extends boolean ? K : never;
}[keyof SquadConfig];

export interface Squad {
	code: string;
	name: string;
	config: SquadConfig;
	updated_at: string;
}

/**
 * The squad this device manages: a squad without owner with its coach key, or one the person
 * coaches with the account that opens it (the credential then, with no key).
 */
export interface CoachSession {
	code: string;
	name: string;
	coach_key?: string;
	/** The user id of that account. */
	account?: string;
}

/** A person's role in a squad. Mirrors the check on `squad_members.role` in the migration. */
export type SquadRole = 'coach' | 'athlete';

/** A squad the signed-in person belongs to, as `my_squads` returns it. */
export interface MySquad {
	code: string;
	name: string;
	role: SquadRole;
}
