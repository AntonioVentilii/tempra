import {
	ANALYTICS_EVENTS,
	ENTRY_PARAM,
	PHONE_MAX_SHORT_SIDE,
	SHARE_ENTRY,
	type AnalyticsEvent,
	type AnalyticsEventProps
} from '#lib/constants/analytics.constants.js';
import type {
	AnalyticsPlatform,
	AnalyticsRole,
	EntryPoint,
	ScreenClass
} from '#lib/types/analytics.js';
import type { SquadConfig } from '#lib/types/config.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';

const PLATFORMS: readonly AnalyticsPlatform[] = ['web', 'ios', 'android'];

/** A fine pointer is a computer; a touch screen is a phone or a tablet by its shortest side. */
export const screenClassOf = ({
	shortSide,
	coarse
}: {
	shortSide: number;
	coarse: boolean;
}): ScreenClass => {
	if (!coarse) {
		return 'desktop';
	}

	return shortSide < PHONE_MAX_SHORT_SIDE ? 'phone' : 'tablet';
};

/** Capacitor names the platform with a free string; anything unknown counts as the web. */
export const platformOf = (raw: string): AnalyticsPlatform =>
	PLATFORMS.find((platform) => platform === raw) ?? 'web';

const areaOf = (path: string): 'athlete' | 'coach' | 'other' => {
	if (path.startsWith('/athlete')) {
		return 'athlete';
	}

	return path.startsWith('/coach') ? 'coach' : 'other';
};

/** The page the app was opened on, or the language share link that led to the home. */
export const entryOf = ({
	pathname,
	searchParams
}: {
	pathname: string;
	searchParams: Pick<URLSearchParams, 'get'>;
}): EntryPoint => {
	if (pathname === '/') {
		return searchParams.get(ENTRY_PARAM) === SHARE_ENTRY ? SHARE_ENTRY : 'home';
	}

	return areaOf(pathname);
};

/**
 * One device can coach a squad and train in another: the page in use says which role an
 * event belongs to, and the squad code goes with that role only.
 */
export const roleOf = ({
	path,
	coachCode,
	athleteCode
}: {
	path: string;
	coachCode?: string;
	athleteCode?: string;
}): { role: AnalyticsRole; squad_code: string | null } => {
	const area = areaOf(path);

	if (area === 'coach' && nonNullish(coachCode)) {
		return { role: 'coach', squad_code: coachCode };
	}

	if (area === 'athlete' && nonNullish(athleteCode)) {
		return { role: 'athlete', squad_code: athleteCode };
	}

	return { role: 'visitor', squad_code: null };
};

/** The parameters a publish changed; arrays compare by content. */
export const changedConfigKeys = ({
	before,
	after
}: {
	before: SquadConfig;
	after: SquadConfig;
}): (keyof SquadConfig)[] =>
	(Object.keys(after) as (keyof SquadConfig)[]).filter(
		(key) => JSON.stringify(before[key]) !== JSON.stringify(after[key])
	);

/** The props of `block_started`: the setup, never the coach's message. */
export const blockSetupOf = (config: SquadConfig): AnalyticsEventProps['block_started'] => ({
	difficulty: config.difficulty,
	block_duration_s: config.block_duration_s,
	game_duration_s: config.game_duration_s,
	games: config.games.length,
	time_pressure: config.time_pressure,
	distractors: config.distractors
});

/** Appends an event and keeps only the newest `max`, so an offline device cannot fill storage. */
export const enqueue = ({
	queue,
	event,
	max
}: {
	queue: AnalyticsEvent[];
	event: AnalyticsEvent;
	max: number;
}): AnalyticsEvent[] => [...queue, event].slice(-max);

/** The queue without the events the server has accepted. */
export const withoutSent = ({
	queue,
	sent
}: {
	queue: AnalyticsEvent[];
	sent: AnalyticsEvent[];
}): AnalyticsEvent[] => {
	const ids = new Set(sent.map(({ id }) => id));

	return queue.filter(({ id }) => !ids.has(id));
};

const isKnownEvent = (item: unknown): item is AnalyticsEvent =>
	typeof item === 'object' &&
	nonNullish(item) &&
	typeof (item as Partial<AnalyticsEvent>).id === 'string' &&
	(ANALYTICS_EVENTS as readonly unknown[]).includes((item as Partial<AnalyticsEvent>).name);

/**
 * The queue read back from storage is untrusted: anything that is not a list of events, or an
 * event under a name an older version had and the catalog no longer has, is dropped.
 */
export const knownEvents = (stored: unknown): AnalyticsEvent[] =>
	Array.isArray(stored) ? stored.filter(isKnownEvent) : [];
