import {
	ANALYTICS_BATCH_MAX,
	ANALYTICS_FLUSH_MS,
	ANALYTICS_QUEUE_MAX,
	ANALYTICS_STORAGE_KEY,
	type AnalyticsEvent,
	type AnalyticsEventName,
	type AnalyticsEventProps
} from '#lib/constants/analytics.constants.js';
import { DEFAULT_LOCALE, type Locale } from '#lib/constants/locale.constants.js';
import { DEFAULT_LOOK } from '#lib/constants/looks.constants.js';
import { supabase } from '#lib/services/supabase.service.js';
import type { EntryPoint } from '#lib/types/analytics.js';
import {
	enqueue,
	knownEvents,
	platformOf,
	roleOf,
	screenClassOf,
	withoutSent
} from '#lib/utils/analytics.utils.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { randomUuid } from '#lib/utils/random.utils.js';
import { readLocal, removeLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { Capacitor } from '@capacitor/core';

// Product analytics with consent. Screens call `track(name, props)` and nothing else: the
// context every event carries is added here. Stores push the consent and what they know
// (language, squads) in, as `haptics.store` does for the vibration switch.

interface Context {
	locale: Locale;
	coachCode?: string;
	athleteCode?: string;
}

let enabled = false;
let context: Context = { locale: DEFAULT_LOCALE };
// One app visit; a new one starts on every load.
const sessionId = randomUuid();
let queue = knownEvents(readLocal<AnalyticsEvent[]>(ANALYTICS_STORAGE_KEY.queue) ?? []);
let flushing: Promise<void> | undefined;

/** Set by the consent store: without consent nothing is queued and nothing is sent. */
export const setAnalyticsEnabled = (on: boolean) => {
	enabled = on;
};

export const setAnalyticsContext = (next: Partial<Context>) => {
	context = { ...context, ...next };
};

const persist = (events: AnalyticsEvent[]) => {
	queue = events;
	writeLocal(ANALYTICS_STORAGE_KEY.queue, events);
};

/** Random, made on the first event after consent, and separate from the presence `deviceId`. */
const installId = (): string => {
	const saved = readLocal<string>(ANALYTICS_STORAGE_KEY.install);

	if (nonNullish(saved)) {
		return saved;
	}

	const fresh = randomUuid();
	writeLocal(ANALYTICS_STORAGE_KEY.install, fresh);

	return fresh;
};

const screenClass = () =>
	screenClassOf({
		shortSide: Math.min(window.innerWidth, window.innerHeight),
		coarse: window.matchMedia('(pointer: coarse)').matches
	});

const sendEvents = async (events: AnalyticsEvent[]) => {
	const { error } = await supabase().rpc('track_events', { p_events: events });

	if (error) {
		throw new Error(error.message);
	}
};

const forgetInstall = async (id: string) => {
	const { error } = await supabase().rpc('forget_analytics', { p_install_id: id });

	if (error) {
		throw new Error(error.message);
	}
};

const sendQueue = async () => {
	while (enabled && queue.length > 0) {
		const batch = queue.slice(0, ANALYTICS_BATCH_MAX);
		await sendEvents(batch);
		// Reread the queue: events tracked while the batch was in flight stay.
		persist(withoutSent({ queue, sent: batch }));
	}
};

const pendingForgets = () => readLocal<string[]>(ANALYTICS_STORAGE_KEY.forget) ?? [];

/** Erasure requests survive being offline: retried on every flush until the server confirms. */
const sendForgets = async () => {
	for (const id of pendingForgets()) {
		await forgetInstall(id);
		const rest = pendingForgets().filter((pending) => pending !== id);

		if (rest.length === 0) {
			removeLocal(ANALYTICS_STORAGE_KEY.forget);
		} else {
			writeLocal(ANALYTICS_STORAGE_KEY.forget, rest);
		}
	}
};

/** Sends pending erasures, then the queue in batches. A failure keeps everything for the next try. */
export const flushAnalytics = (): Promise<void> => {
	flushing ??= (async () => {
		try {
			await sendForgets();
			await sendQueue();
		} catch {
			// Offline or refused: the queue and the erasures stay, the next flush retries.
		} finally {
			flushing = undefined;
		}
	})();

	return flushing;
};

export const track = <N extends AnalyticsEventName>(name: N, props: AnalyticsEventProps[N]) => {
	if (!enabled) {
		return;
	}

	const { coachCode, athleteCode, locale } = context;
	const event: AnalyticsEvent = {
		id: randomUuid(),
		name,
		occurred_at: new Date().toISOString(),
		install_id: installId(),
		session_id: sessionId,
		...roleOf({ path: window.location.pathname, coachCode, athleteCode }),
		look: DEFAULT_LOOK,
		locale,
		platform: platformOf(Capacitor.getPlatform()),
		app_version: __APP_VERSION__,
		screen: screenClass(),
		props
	};
	persist(enqueue({ queue, event, max: ANALYTICS_QUEUE_MAX }));

	if (queue.length >= ANALYTICS_BATCH_MAX) {
		void flushAnalytics();
	}
};

/**
 * Consent withdrawn or the device erased: drop the queue and the install id, then delete
 * what this install sent. A batch already in flight lands first, so it is deleted too.
 */
export const forgetAnalytics = async (): Promise<void> => {
	enabled = false;
	persist([]);
	const id = readLocal<string>(ANALYTICS_STORAGE_KEY.install);
	removeLocal(ANALYTICS_STORAGE_KEY.install);

	if (nonNullish(id)) {
		writeLocal(ANALYTICS_STORAGE_KEY.forget, [...pendingForgets(), id]);
	}

	await flushing;
	await flushAnalytics();
};

/** Tracks the opening and keeps the queue moving: every 30 s, when hidden, when back online. */
export const startAnalytics = ({ entry }: { entry: EntryPoint }): (() => void) => {
	track('app_opened', { entry });
	void flushAnalytics();

	const flush = () => void flushAnalytics();
	const onVisibility = () => {
		if (document.visibilityState === 'hidden') {
			flush();
		}
	};
	const timer = setInterval(flush, ANALYTICS_FLUSH_MS);
	document.addEventListener('visibilitychange', onVisibility);
	window.addEventListener('online', flush);

	return () => {
		clearInterval(timer);
		document.removeEventListener('visibilitychange', onVisibility);
		window.removeEventListener('online', flush);
	};
};
