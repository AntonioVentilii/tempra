import type {
	CoachSession,
	Difficulty,
	GameKey,
	InviteStep,
	JoinRequest,
	MyAthletes,
	MyCoach,
	MyInvite,
	MySquad,
	Squad,
	SquadConfig,
	SquadInvite,
	SquadMember,
	SquadPeople,
	SquadPerson,
	SquadRole
} from '#lib/types/config.js';
import type { GameProps, TrialFeedback } from '#lib/types/game.js';
import type { AthleteProgress, BlockResult, RemoteResult } from '#lib/types/result.js';
import type { AthleteSummary } from '#lib/types/roster.js';
import type {
	Connection,
	Connections,
	Profile,
	ProfileEdits,
	ProviderAvailability,
	SignInProvider
} from '#lib/types/account.js';
import type { Component, Snippet } from 'svelte';
import type { ClassValue } from 'svelte/elements';

/**
 * The looks Tempra can wear. A look is a folder of views under
 * `src/lib/components/looks/<id>/` plus its tokens under `[data-look='<id>']` in
 * `src/app.css`. Essenziale replaced the first look, `base`, on 2026-12-13.
 */
export const LOOKS = ['essenziale', 'gioco', 'spogliatoio', 'sprint'] as const;

export type LookId = (typeof LOOKS)[number];

/*
 * The contract of a look: every view it may draw, grouped by the surface that
 * shows it, and the props each one takes.
 * Routes and the block runner keep the logic (stores, services, realtime,
 * outbox, presence, clocks) and hand a view only data and actions, so a look
 * changes how Tempra looks and never what it does.
 *
 * Every look exposes the same hooks, for tests and assistive technology:
 * `data-tid` where the default look has one, `data-stim` on a game's stimulus,
 * `data-answer` on every answer a game takes, `data-kpi-value` on a KPI's number,
 * real buttons, links and labelled inputs, and the accessible names the default look gives.
 */

export interface HeaderTab {
	href: string;
	label: string;
	active: boolean;
}

/**
 * The frame of every page. Locale and vibration are read and set through their stores, which own them.
 * It sets `--shell-header`, its header's height, so a page can fill the first screen under it.
 */
export interface ShellProps {
	tabs: HeaderTab[];
	hapticsSupported: boolean;
	version: string;
	/** The look on screen, and this device's choice of another (the footer's picker). */
	look: LookId;
	onLook: (to: LookId) => void;
	/** The page. */
	children: Snippet;
}

/** "Ti piace così?": asked once, after a first use, over every look in `LOOKS` (names and taglines: the catalog's `look.<id>.*`). */
export interface LookOfferProps {
	/** The look on screen: answering with it keeps it. */
	current: LookId;
	onAnswer: (to: LookId) => void;
}

/** What every account view gets beside its own: an action running, and the last failure. */
interface AccountFormProps {
	busy: boolean;
	error: string | undefined;
}

/** Signed out: a provider, or an e-mail address for a code. */
export interface SignInProps extends AccountFormProps {
	/** Which providers are switched on; `undefined` while it is read (see `providerState`). */
	providers: ProviderAvailability | undefined;
	onSendCode: (email: string) => void;
	onProvider: (provider: SignInProvider) => void;
}

/** The code sent to `email`, typed back. */
export interface EmailCodeProps extends AccountFormProps {
	email: string;
	onVerifyCode: (code: string) => void;
	/** Back to the e-mail field. */
	onRestart: () => void;
}

/** Signed in: the profile, which is `undefined` until the person chooses a handle. */
export interface ProfileProps extends AccountFormProps {
	email: string | undefined;
	providers: ProviderAvailability | undefined;
	profile: Profile | undefined;
	onSave: (edits: ProfileEdits) => void;
	/** The providers tied to the account; `undefined` until read. */
	connections: Connections | undefined;
	/** Leaves for the provider's page to tie it to the account. */
	onLink: (provider: SignInProvider) => void;
	onUnlink: (connection: Connection) => void;
	onSignOut: () => void;
	/** Deletes the account for good, after asking. */
	onDelete: () => void;
}

/** A squad's link opened (`/join`): signed in with a name, the person joins from here. */
export interface InviteProps extends AccountFormProps {
	step: InviteStep;
	/** What the link opens; `undefined` while it is read or once it no longer works. */
	invite: SquadInvite | undefined;
	/** Signed out or with no name yet: to the account page, which sends the person back here. */
	onAccount: () => void;
	/** Joins: an athlete with their answer about earlier results, a coach with none. */
	onJoin: (sharesHistory?: boolean) => void;
}

/** Signed in: the invites by handle waiting for the athlete (`my_invites`). */
export interface AccountInvitesProps {
	invites: MyInvite[];
	busy: boolean;
	/** Accepts with the athlete's answer about earlier results, or declines with none. */
	onAnswer: (invite: MyInvite, sharesHistory?: boolean) => void;
}

/** Signed in: the athlete's coach and the one they wait for, if any (`my_coach`). */
export interface AccountCoachProps {
	coaches: MyCoach[];
	busy: boolean;
	/** The athlete's answer about earlier results. */
	onShare: (share: boolean) => void;
	/** Leaves the coach, after asking; takes the name the question uses. */
	onLeave: (coach: string) => void;
	/** Stops waiting for a coach's seat; takes the coach's name. */
	onStopWaiting: (coach: string) => void;
}

export interface PrivacyProps {
	/** Erases everything this device keeps, after asking. */
	onEraseDevice: () => void;
}

/**
 * Every block of the athlete the device keeps, newest first: lists and the trend read it.
 * The device keeps its latest blocks of all athletes up to a cap (`results.store`), so what
 * counts every block (level, record, streak) comes from `AthleteProgress`. How many a list or a
 * trend shows is the look's choice.
 */
export type AthleteBlocks = BlockResult[];

export interface AthleteJoinProps {
	/** The first values of the fields: the code from a shared link, the last name used. */
	code: string;
	name: string;
	joining: boolean;
	error: string | undefined;
	onJoin: (params: { code: string; name: string }) => void;
}

export interface AthleteHomeProps {
	squad: Squad;
	/** The first value of the name field. */
	name: string;
	realtimeLive: boolean;
	/** Results waiting to be sent. */
	pending: number;
	history: AthleteBlocks;
	progress: AthleteProgress;
	/** The level the next block is played at: the coach's, or where auto-adapt has brought the athlete. */
	difficulty: Difficulty;
	/** The name field changed: save it and tell the coach. */
	onRename: (name: string) => void;
	onStart: (name: string) => void;
	onLeave: () => void;
}

export interface BlockProps {
	/** The game in its slot or announced next; `undefined` before the first. */
	game: GameKey | undefined;
	/** False while the next game is announced, true while it is played. */
	playing: boolean;
	/** The rule of the game, shown while it is announced and while it is played. */
	hint: string;
	/** Seconds left in the block and in the game slot. */
	leftS: number;
	gameLeftS: number;
	/** The block is about to end: the clock warns. */
	ending: boolean;
	/** Share of the block gone, from 0 to 1. */
	progress: number;
	points: number;
	distractors: boolean;
	onAbort: () => void;
	/** The game view, mounted and remounted by the runner: render it while `playing`. */
	children: Snippet;
}

export interface SummaryProps {
	result: BlockResult;
	/** The level the next block starts at, when auto-adapt changes it. */
	nextDifficulty?: Difficulty;
	/** The blocks before `result`, for the change since the last one and the trend. */
	history: AthleteBlocks;
	/** The progress before `result`: the XP it adds to and the record it may beat. */
	progress: AthleteProgress;
	onBack: () => void;
}

export interface CoachStartProps {
	busy: boolean;
	onCreate: (name: string) => void;
	onRestore: (params: { code: string; key: string }) => void;
}

/** Signed in: the squads the person belongs to, as coach or athlete. */
export interface MySquadsProps {
	squads: MySquad[];
	onOpen: (squad: MySquad) => void;
}

export interface SquadCardProps {
	session: CoachSession;
	realtimeLive: boolean;
	/** When the coach last published the parameters. */
	updatedAt: string | undefined;
	onCopyAthleteLink: () => void;
	/** Only for a squad reached with its key: one the coach owns opens with the account. */
	onCopyCoachLink: (() => void) | undefined;
	onLeave: () => void;
}

/** The squad's links: athletes' (valid until revoked, also as a QR) and, for the owner, a coach's. */
export interface SquadInvitesProps {
	/** The whole address of each live link. */
	links: Partial<Record<SquadRole, string>>;
	/** The links the coach looking may make (`SquadPeople['invitable']`). */
	invitable: SquadRole[];
	/** The people invited by handle into the squad who have not answered yet. */
	handleInvites: SquadPerson[];
	busy: boolean;
	/** Invites one person by handle into the squad; the outcome is said by the page. */
	onInviteHandle: (handle: string) => void;
	onCancelInvite: (person: SquadPerson) => void;
	onCreate: (role: SquadRole) => void;
	onCopy: (role: SquadRole) => void;
	onRevoke: (role: SquadRole) => void;
}

/** Who is in the squad, the seats its athletes take, and who asks to join a full squad. */
export interface SquadMembersProps {
	people: SquadPeople;
	busy: boolean;
	onAccept: (request: JoinRequest) => void;
	onDecline: (request: JoinRequest) => void;
	/** After asking: the seat frees up, the member's results stay. */
	onRemove: (member: SquadMember) => void;
	/** Opens an athlete's own program. */
	onProgram: (member: SquadMember) => void;
}

/** The signed-in coach's athletes outside any squad: invite by handle, the avulso, the waiting. */
export interface MyAthletesProps {
	athletes: MyAthletes;
	busy: boolean;
	onInviteHandle: (handle: string) => void;
	onCancelInvite: (person: SquadPerson) => void;
	onAccept: (request: JoinRequest) => void;
	onDecline: (request: JoinRequest) => void;
	/** After asking: the seat frees up, their results stay theirs. */
	onRemove: (person: SquadPerson) => void;
	/** Opens the athlete's program. */
	onProgram: (person: SquadPerson) => void;
}

export interface RosterProps {
	roster: AthleteSummary[];
	selected: string | undefined;
	onSelect: (name: string) => void;
}

export interface AthleteHistoryProps {
	name: string;
	/** The athlete's blocks, newest first. */
	results: RemoteResult[];
	onClose: () => void;
	onDelete: () => void;
}

/** Edits a draft of the config; the route remounts it whenever the published one changes. */
export interface ConfigFormProps {
	config: SquadConfig;
	busy: boolean;
	onPublish: (config: SquadConfig) => void;
	/** What the action says, already in the person's language: publishing to the squad by default. */
	action?: string;
	/** The start of the form's field ids, when another form is on the same page: `c` by default. */
	idPrefix?: string;
}

/** One athlete's program: the squad's (or the default) with what the coach changed for them. */
export interface AthleteProgramProps {
	/** The athlete's name, as the coach's lists show it. */
	name: string;
	/** Whether the athlete is in a squad, whose program the fields left alone follow. */
	inSquad: boolean;
	/** The program the athlete plays now. */
	config: SquadConfig;
	busy: boolean;
	onSave: (config: SquadConfig) => void;
	/** Back to the squad's program, or the default one. */
	onReset: () => void;
	onClose: () => void;
}

export interface ResultsTableProps {
	results: RemoteResult[];
	onRefresh: () => void;
}

export interface SquadDeleteProps {
	busy: boolean;
	onDelete: () => void;
}

/*
 * One group of views per surface, so each route loads only its own. A look
 * provides each group in its folder (`<look>/shell.ts`, `pages.ts`, `athlete.ts`,
 * `coach.ts`, `games.ts`) and registers it in the matching registry
 * (`looks/shell.ts`...).
 */

export interface ShellViews {
	shell: Component<ShellProps>;
	lookOffer: Component<LookOfferProps>;
}

export interface PageViews {
	landing: Component;
	privacy: Component<PrivacyProps>;
	terms: Component;
}

export interface AccountViews {
	signIn: Component<SignInProps>;
	emailCode: Component<EmailCodeProps>;
	profile: Component<ProfileProps>;
	coach: Component<AccountCoachProps>;
	invites: Component<AccountInvitesProps>;
	invite: Component<InviteProps>;
}

export interface AthleteViews {
	athleteJoin: Component<AthleteJoinProps>;
	athleteHome: Component<AthleteHomeProps>;
	block: Component<BlockProps>;
	summary: Component<SummaryProps>;
}

export interface CoachViews {
	coachStart: Component<CoachStartProps>;
	mySquads: Component<MySquadsProps>;
	myAthletes: Component<MyAthletesProps>;
	squadCard: Component<SquadCardProps>;
	squadInvites: Component<SquadInvitesProps>;
	squadMembers: Component<SquadMembersProps>;
	roster: Component<RosterProps>;
	athleteHistory: Component<AthleteHistoryProps>;
	configForm: Component<ConfigFormProps>;
	athleteProgram: Component<AthleteProgramProps>;
	resultsTable: Component<ResultsTableProps>;
	squadDelete: Component<SquadDeleteProps>;
}

/** One view per game: it builds the game's model with `mountGame` and draws it. */
export type GameViews = Record<GameKey, Component<GameProps>>;

/**
 * The props of a look's game stage, the layout its six game views share: the stimulus, the
 * per-trial line of a trial loop, the right/wrong mark of the last answer, the answers.
 */
export interface GameStageProps {
	feedback: TrialFeedback | undefined;
	/** A trial loop's per-trial time, drawn as the line under the stimulus. */
	timer?: { timerMs: number | undefined; trialId: number };
	stimulus: Snippet;
	/** Two or four answers, two per row. */
	answers?: Snippet;
}

/** The props of one answer of a look's game: a real button that carries `data-answer`. */
export interface GameAnswerProps {
	/** The accessible name, when the content alone does not say it. */
	label?: string;
	/** A Stroop ink to paint the answer with; the look's own ground otherwise. */
	ink?: string;
	/** A Trail cell: shaped by the grid, and off once done. */
	class?: ClassValue;
	disabled?: boolean;
	onclick: () => void;
	children: Snippet;
}

/**
 * A look's game language: the stage its games share and one answer. The game views in
 * `looks/common/games/` draw with the parts of the look on screen (`GAME_PARTS`), so a look whose
 * games differ only there registers those views instead of copying them.
 */
export interface GameParts {
	stage: Component<GameStageProps>;
	answer: Component<GameAnswerProps>;
}
