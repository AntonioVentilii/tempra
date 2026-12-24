import {
	ANALYTICS_BATCH_MAX,
	ANALYTICS_FLUSH_MS,
	ANALYTICS_QUEUE_MAX,
	ANALYTICS_STORAGE_KEY,
	SHARE_ENTRY,
	type AnalyticsEvent,
	type AnalyticsEventName,
	type AnalyticsEventProps
} from '#lib/constants/analytics.constants.js';
import { DEFAULT_LOCALE, type Locale } from '#lib/constants/locale.constants.js';
import { DEFAULT_LOOK } from '#lib/constants/looks.constants.js';
import type { LookId } from '#lib/types/look.js';
import type { EntryPoint } from '#lib/types/analytics.js';
import { knownEvents, platformOf, roleOf, screenClassOf } from '#lib/utils/analytics.utils.js';
import { storedRandomId } from '#lib/utils/device.utils.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { randomUuid } from '#lib/utils/random.utils.js';
import { readLocal, removeLocal, storedList } from '#lib/utils/storage.utils.js';
import { Capacitor } from '@capacitor/core';

// Product analytics. Screens call `track(name, props)` and nothing else: the context every
// event carries is added here. The locale, look, squad and coach stores push in what they know,
// as `haptics.store` does for the vibration switch, so this service imports no store.

interface Context {
	locale: Locale;
	look: LookId;
	coachCode?: string;
	athleteCode?: string;
}

let context: Context = { locale: DEFAULT_LOCALE, look: DEFAULT_LOOK };
// One app visit; a new one starts on every load.
const sessionId = randomUuid();
const queue = storedList<AnalyticsEvent>({
	key: ANALYTICS_STORAGE_KEY.queue,
	parse: knownEvents,
	max: ANALYTICS_QUEUE_MAX
});
// Erasure requests survive being offline: retried on every flush until the server confirms.
const forgets = storedList<string>({ key: ANALYTICS_STORAGE_KEY.forget });
let flushing: Promise<void> | undefined;

export const setAnalyticsContext = (next: Partial<Context>) => {
	context = { ...context, ...next };
};

const screenClass = () =>
	screenClassOf({
		shortSide: Math.min(window.innerWidth, window.innerHeight),
		coarse: window.matchMedia('(pointer: coarse)').matches
	});

// Loaded on the first send, not with the app: pages that never send keep supabase-js out. Sent
// without the session, so statistics never carry the account of whoever is signed in.
const rpc = async (fn: 'track_events' | 'forget_analytics', args: Record<string, unknown>) => {
	const { anonymousSupabase, throwIfError } = await import('#lib/services/supabase.service.js');
	const { error } = await anonymousSupabase().rpc(fn, args);

	throwIfError(error);
};

const sendForgets = async () => {
	for (const id of forgets.items()) {
		await rpc('forget_analytics', { p_install_id: id });
		forgets.remove([id]);
	}
};

const sendQueue = async () => {
	while (queue.items().length > 0) {
		const batch = queue.items().slice(0, ANALYTICS_BATCH_MAX);
		await rpc('track_events', { p_events: batch });
		queue.remove(batch);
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
	const { coachCode, athleteCode, locale, look } = context;
	queue.push({
		id: randomUuid(),
		name,
		occurred_at: new Date().toISOString(),
		install_id: storedRandomId(ANALYTICS_STORAGE_KEY.install),
		session_id: sessionId,
		...roleOf({ path: window.location.pathname, coachCode, athleteCode }),
		look,
		locale,
		platform: platformOf(Capacitor.getPlatform()),
		app_version: __APP_VERSION__,
		screen: screenClass(),
		props
	});

	if (queue.items().length >= ANALYTICS_BATCH_MAX) {
		void flushAnalytics();
	}
};

/**
 * The device erased from the privacy page: drop the queue and the install id, then delete
 * what this install sent. A batch already in flight lands first, so it is deleted too.
 */
export const forgetAnalytics = async (): Promise<void> => {
	queue.clear();
	const id = readLocal<string>(ANALYTICS_STORAGE_KEY.install);
	removeLocal(ANALYTICS_STORAGE_KEY.install);

	if (nonNullish(id)) {
		forgets.push(id);
	}

	await flushing;
	await flushAnalytics();
};

/** A language share link leaves its mark on the device once, just before it opens the home. */
const takeEntry = (fallback: EntryPoint): EntryPoint => {
	const marked = readLocal<unknown>(ANALYTICS_STORAGE_KEY.entry);
	removeLocal(ANALYTICS_STORAGE_KEY.entry);

	return marked === SHARE_ENTRY ? SHARE_ENTRY : fallback;
};

/**
 * Tracks the opening and keeps the queue moving: every `ANALYTICS_FLUSH_MS`, when the app goes
 * to the background and when it comes back online.
 */
export const startAnalytics = ({ entry }: { entry: EntryPoint }): (() => void) => {
	track('app_opened', { entry: takeEntry(entry) });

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
