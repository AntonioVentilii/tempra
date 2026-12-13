import type { Difficulty, GameKey, Squad, SquadConfig, CoachSession } from '#lib/types/config.js';
import type { GameProps } from '#lib/types/game.js';
import type { BlockResult, RemoteResult } from '#lib/types/result.js';
import type { AthleteSummary } from '#lib/types/roster.js';
import type { Component, Snippet } from 'svelte';

/*
 * The contract of a look: every view it may draw and the props each one takes.
 * Routes and the block runner keep the logic (stores, services, realtime,
 * outbox, presence, clocks) and hand a view only data and actions, so a look
 * changes how Tempra looks and never what it does.
 *
 * Every look exposes the same hooks, for tests and assistive technology:
 * `data-tid` where the base look has one, `data-stim` on a game's stimulus,
 * `data-answer` on every answer a game takes, `data-kpi-value` on a KPI's number,
 * real buttons, links and labelled inputs, and the accessible names the base look gives.
 */

export interface HeaderTab {
	href: string;
	label: string;
	active: boolean;
}

export interface HeaderProps {
	tabs: HeaderTab[];
}

/** Locale and vibration are read and set through their stores, which own them. */
export interface FooterProps {
	hapticsSupported: boolean;
	version: string;
}

export interface PrivacyProps {
	/** Erases everything this device keeps, after asking. */
	onEraseDevice: () => void;
}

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
	/** The athlete's latest blocks on this device, newest first. */
	history: BlockResult[];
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
	difficulty: Difficulty;
	/** Seconds left in the block and in the game slot. */
	leftS: number;
	gameLeftS: number;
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
	onBack: () => void;
}

export interface CoachStartProps {
	busy: boolean;
	onCreate: (name: string) => void;
	onRestore: (params: { code: string; key: string }) => void;
}

export interface SquadCardProps {
	session: CoachSession;
	realtimeLive: boolean;
	/** When the coach last published the parameters. */
	updatedAt: string | undefined;
	onCopyAthleteLink: () => void;
	onCopyCoachLink: () => void;
	onLeave: () => void;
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
}

export interface ResultsTableProps {
	results: RemoteResult[];
	onRefresh: () => void;
}

export interface SquadDeleteProps {
	busy: boolean;
	onDelete: () => void;
}

export interface ScreenViews {
	header: Component<HeaderProps>;
	footer: Component<FooterProps>;
	landing: Component;
	privacy: Component<PrivacyProps>;
	terms: Component;
	athleteJoin: Component<AthleteJoinProps>;
	athleteHome: Component<AthleteHomeProps>;
	block: Component<BlockProps>;
	summary: Component<SummaryProps>;
	coachStart: Component<CoachStartProps>;
	squadCard: Component<SquadCardProps>;
	roster: Component<RosterProps>;
	athleteHistory: Component<AthleteHistoryProps>;
	configForm: Component<ConfigFormProps>;
	resultsTable: Component<ResultsTableProps>;
	squadDelete: Component<SquadDeleteProps>;
}

/** One view per game: it creates the game's model from `GameProps` and starts it on mount. */
export type GameViews = Record<GameKey, Component<GameProps>>;

/** Every view: what the default look provides. */
export interface LookViews {
	screens: ScreenViews;
	games: GameViews;
}

/** What any other look provides: the views it leaves out come from the default look. */
export interface PartialLookViews {
	screens?: Partial<ScreenViews>;
	games?: Partial<GameViews>;
}
