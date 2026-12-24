import type { LookId } from '#lib/types/look.js';

export const GAME_KEYS = ['stroop', 'gonogo', 'nback', 'flanker', 'math', 'trail'] as const;

export type GameKey = (typeof GAME_KEYS)[number];

export type Difficulty = 1 | 2 | 3 | 4 | 5;

/** The order of a block's games: the one the coach set, or shuffled again for every block. */
export type GameOrder = 'set' | 'random';

/** How a block ends: when its time is up, or when every game has had its rounds. */
export type BlockMode = 'time' | 'rounds';

/**
 * The parameters a coach controls remotely. Stored as JSON in `squad_config.config`; athletes read
 * them again when a signal says they changed.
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

/** Someone in a coach's lists: who, by their profile's name, and since when. */
export type SquadPerson = Pick<SquadMember, 'user_id' | 'name' | 'since'>;

/** Someone who accepted while the coach had no seat left: they wait until a coach lets them in or says no. */
export type JoinRequest = SquadPerson;

/** An athlete who left the squad's coach, or switched to another, still within their grace. */
export interface LeftAthlete extends JoinRequest {
	reason: 'left' | 'switched';
}

/** Who is in a squad and who asks to be, for its coaches (`squad_people`). */
export interface SquadPeople {
	/** The owner's seats, their athletes, in any squad of theirs or in none, and whether that is all; the database keeps the count. */
	seats: number;
	athletes: number;
	full: boolean;
	/** Whether the caller owns the squad: only the owner invites and removes coaches and deletes it. */
	owner: boolean;
	/**
	 * The links the caller may make, as the database decides: athletes' only in a squad with an owner
	 * (who becomes their coach), coaches' only for the owner.
	 */
	invitable: SquadRole[];
	/** The live link token of each role; a coach's only for the owner. */
	invites: Partial<Record<SquadRole, string>>;
	members: SquadMember[];
	requests: JoinRequest[];
	left: LeftAthlete[];
	/** The people invited by handle into the squad who have not answered yet. */
	handle_invites: SquadPerson[];
}

/** What inviting by handle did: sent, no such handle, the coach's own, or already trained there by that coach. */
export type HandleInviteOutcome = 'sent' | 'unknown' | 'own' | 'already';

/** The signed-in coach's people outside any squad (`my_athletes`): their seats and lists. */
export interface MyAthletes extends Pick<SquadPeople, 'seats' | 'athletes' | 'full'> {
	/** Avulso athletes: linked to the coach with no squad. */
	avulso: SquadPerson[];
	/** Invites by handle with no squad, not answered yet. */
	invites: SquadPerson[];
	/** Athletes who accepted with no squad and wait for a seat. */
	waiting: JoinRequest[];
}

/** An invite by handle waiting for the signed-in athlete (`my_invites`). */
export interface MyInvite {
	id: string;
	coach: string | null;
	/** The squad it invites into; none for an avulso athlete. */
	squad: string | null;
	since: string;
	/** Whether accepting ends a link with another coach. */
	switches: boolean;
	/** That coach's name, if they have one. */
	current_coach: string | null;
}

/** What a link opens, as `invite_squad` tells whoever holds it. */
export interface SquadInvite {
	name: string;
	role: SquadRole;
	/** The squad's owner, who becomes the coach of an athlete who joins; none without a profile. */
	coach: string | null;
	/** For an athlete who trains with another coach: joining ends it. */
	switches: boolean;
	/** That coach's name, if they have one. */
	current_coach: string | null;
}

/** Joining by a link: in, with the squad, or waiting because the coach has no seat left. */
export type InviteAnswer = ({ status: 'member' } & MySquad) | { status: 'waiting' };

/** An athlete's answer to an invite by handle, as the database tells it back. */
export type InviteReply = InviteAnswer['status'] | 'declined';

/** The signed-in athlete's coach (`my_coach`), or the coach they wait for. */
export interface MyCoach {
	coach: string | null;
	squad: string | null;
	since: string;
	/** Whether the coach also sees the results from before the link; none until the athlete answers. */
	shares_history: boolean | null;
	status: 'active' | 'paused' | 'waiting';
}

/**
 * Where someone who opened a squad's link stands: the link being read (or who is signed in), a link
 * that no longer works, signed out, signed in with no name yet, ready to join, or waiting for a seat.
 */
export type InviteStep = 'reading' | 'gone' | 'sign-in' | 'profile' | 'ready' | 'waiting';
