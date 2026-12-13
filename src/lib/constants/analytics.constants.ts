import type { Locale } from '#lib/constants/locale.constants.js';
import type {
	AnalyticsPlatform,
	AnalyticsRole,
	EntryPoint,
	LookChangeSource,
	ScreenClass
} from '#lib/types/analytics.js';
import type { Difficulty, GameKey, SquadConfig } from '#lib/types/config.js';
import type { LookId } from '#lib/constants/looks.constants.js';

// The event catalog: the one place where an event is named and typed. Every property is a
// closed value (a number, a flag, a key from a fixed list), never free text, so a name, a
// squad name or a coach message cannot end up in an event by mistake.

type NoProps = Record<string, never>;

/** The block parameters an athlete plays with, as the coach set them. */
interface BlockSetup {
	difficulty: Difficulty;
	block_duration_s: number;
	game_duration_s: number;
	games: number;
	time_pressure: boolean;
	distractors: boolean;
}

export interface AnalyticsEventProps {
	app_opened: { entry: EntryPoint };
	squad_created: NoProps;
	squad_restored: NoProps;
	squad_deleted: NoProps;
	squad_joined: NoProps;
	squad_left: NoProps;
	config_published: {
		changed: (keyof SquadConfig)[];
		difficulty: Difficulty;
		block_duration_s: number;
		games: number;
	};
	block_started: BlockSetup;
	block_finished: { seconds: number };
	block_aborted: { seconds: number; game?: GameKey };
	athlete_history_opened: NoProps;
	athlete_results_deleted: NoProps;
	locale_changed: { from: Locale; to: Locale };
	haptics_changed: { on: boolean };
	// Stage 2, with the look picker: declared now so the catalog is complete.
	look_changed: { from: LookId; to: LookId; source: LookChangeSource };
	look_offer_shown: NoProps;
	look_offer_answered: { kept: boolean; to: LookId };
	squad_look_default_set: { to: LookId };
}

/**
 * Every event the app may send; `track` refuses any other name at compile time. Mirrored by
 * the `analytics_events_name_known` constraint in the database: a new event needs a migration
 * that replaces it, or the server drops the event.
 */
export const ANALYTICS_EVENTS = [
	'app_opened',
	'squad_created',
	'squad_restored',
	'squad_deleted',
	'squad_joined',
	'squad_left',
	'config_published',
	'block_started',
	'block_finished',
	'block_aborted',
	'athlete_history_opened',
	'athlete_results_deleted',
	'locale_changed',
	'haptics_changed',
	'look_changed',
	'look_offer_shown',
	'look_offer_answered',
	'squad_look_default_set'
] as const satisfies readonly (keyof AnalyticsEventProps)[];

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

/** One row of `analytics_events`, as the device queues and sends it. */
export interface AnalyticsEvent {
	id: string;
	name: AnalyticsEventName;
	occurred_at: string;
	install_id: string;
	session_id: string;
	role: AnalyticsRole;
	squad_code: string | null;
	look: LookId;
	locale: Locale;
	platform: AnalyticsPlatform;
	app_version: string;
	screen: ScreenClass;
	props: AnalyticsEventProps[AnalyticsEventName];
}

/** Most events per `track_events` call; mirrors the limit inside the SQL function. */
export const ANALYTICS_BATCH_MAX = 50;

/** Most events kept on a device that stays offline; the oldest go first. */
export const ANALYTICS_QUEUE_MAX = 500;

/** How often the queue is sent while the app is open. */
export const ANALYTICS_FLUSH_MS = 30_000;

/** Below this shortest side (CSS px) a touch screen is a phone, above it a tablet. */
export const PHONE_MAX_SHORT_SIDE = 600;

/** Query parameter a language share link adds when it opens the home (`/?from=share`). */
export const ENTRY_PARAM = 'from';
export const SHARE_ENTRY: EntryPoint = 'share';

/** Where analytics keeps its state on the device (see `storage.utils`). */
export const ANALYTICS_STORAGE_KEY = {
	consent: 'analytics.consent',
	install: 'analytics.install',
	queue: 'analytics.queue',
	forget: 'analytics.forget'
} as const;
