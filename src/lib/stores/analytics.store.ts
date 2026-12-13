import { ANALYTICS_STORAGE_KEY } from '#lib/constants/analytics.constants.js';
import {
	forgetAnalytics,
	setAnalyticsContext,
	setAnalyticsEnabled
} from '#lib/services/analytics.service.js';
import { coachStore } from '#lib/stores/coach.store.js';
import { localeStore } from '#lib/stores/locale.store.js';
import { squadStore } from '#lib/stores/squad.store.js';
import type { AnalyticsConsent } from '#lib/types/analytics.js';
import { readLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { writable } from 'svelte/store';

/** Undefined until the person answers the consent card: nothing is tracked before a yes. */
export const analyticsConsentStore = writable<AnalyticsConsent | undefined>(
	readLocal<AnalyticsConsent>(ANALYTICS_STORAGE_KEY.consent)
);

analyticsConsentStore.subscribe((consent) => setAnalyticsEnabled(consent === 'granted'));
localeStore.subscribe((locale) => setAnalyticsContext({ locale }));
squadStore.subscribe((squad) => setAnalyticsContext({ athleteCode: squad?.code }));
coachStore.subscribe((session) => setAnalyticsContext({ coachCode: session?.code }));

/** A no also deletes what this device already sent. */
export const setAnalyticsConsent = (granted: boolean) => {
	const consent: AnalyticsConsent = granted ? 'granted' : 'denied';
	writeLocal(ANALYTICS_STORAGE_KEY.consent, consent);
	analyticsConsentStore.set(consent);

	if (!granted) {
		void forgetAnalytics();
	}
};
