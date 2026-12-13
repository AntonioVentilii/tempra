import { setAnalyticsContext } from '#lib/services/analytics.service.js';
import type { CoachSession } from '#lib/types/config.js';
import { readLocal, removeLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { writable } from 'svelte/store';

const KEY = 'coach';

/** Code + coach key of the squad this device manages. The key is the only credential. */
export const coachStore = writable<CoachSession | undefined>(readLocal<CoachSession>(KEY));

coachStore.subscribe((session) => setAnalyticsContext({ coachCode: session?.code }));

export const setCoachSession = (session: CoachSession) => {
	writeLocal(KEY, session);
	coachStore.set(session);
};

export const clearCoachSession = () => {
	removeLocal(KEY);
	coachStore.set(undefined);
};
