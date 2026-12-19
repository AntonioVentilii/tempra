import type { LookId } from '#lib/types/look.js';

export const GAME_KEYS = ['stroop', 'gonogo', 'nback', 'flanker', 'math', 'trail'] as const;

export type GameKey = (typeof GAME_KEYS)[number];

export type Difficulty = 1 | 2 | 3 | 4 | 5;

/** The order of a block's games: the one the coach set, or shuffled again for every block. */
export type GameOrder = 'set' | 'random';

/** How a block ends: when its time is up, or when every game has had its rounds. */
export type BlockMode = 'time' | 'rounds';

/**
 * The parameters a coach controls remotely. Stored as JSON in
 * `squad_config.config` and pushed to athletes over realtime.
 */
export interface SquadConfig {
	difficulty: Difficulty;
	games: GameKey[];
	game_order: GameOrder;
	block_mode: BlockMode;
	/** By time only: how long the block lasts. */
	block_duration_s: number;
	/** By rounds only: how many times each game is played. */
	rounds: number;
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

/** A person's role in a squad. Mirrors the domain `squad_role` in the migrations. */
export type SquadRole = 'coach' | 'athlete';

/** A squad the signed-in person belongs to, as `my_squads` returns it. */
export interface MySquad {
	code: string;
	name: string;
	role: SquadRole;
}

/** A member of a squad as its coaches see them, from `squad_people`. */
export interface SquadMember {
	user_id: string;
	/** The profile's name, or its handle; none for a coach who never chose one. */
	name: string | null;
	role: SquadRole;
	/** The owner of the squad, who cannot be removed. */
	owner: boolean;
	/** Whether the coach looking may take them out, as the database decides. */
	removable: boolean;
	since: string;
}

/** Someone who asked to join while the squad was full; a coach lets them in or says no. */
export type JoinRequest = Pick<SquadMember, 'user_id' | 'name' | 'since'>;

/** Who is in a squad and who asks to be, for its coaches (`squad_people`). */
export interface SquadPeople {
	/** How many athletes the squad holds, how many it has and whether that is all; the database keeps the count. */
	seats: number;
	athletes: number;
	full: boolean;
	/** Whether the caller owns the squad: only the owner invites and removes coaches and deletes it. */
	owner: boolean;
	/** The live link token of each role; a coach's only for the owner. */
	invites: Partial<Record<SquadRole, string>>;
	members: SquadMember[];
	requests: JoinRequest[];
}

/** What a link opens, as `invite_squad` tells whoever holds it. */
export interface SquadInvite {
	name: string;
	role: SquadRole;
}

/** Joining by a link: in, with the squad, or waiting for a coach because the squad is full. */
export type InviteAnswer = ({ status: 'member' } & MySquad) | { status: 'requested' };

/**
 * Where someone who opened a squad's link stands: the link being read (or who is signed in), a link
 * that no longer works, signed out, signed in with no name yet, ready to join, or waiting for a coach.
 */
export type InviteStep = 'reading' | 'gone' | 'sign-in' | 'profile' | 'ready' | 'requested';
