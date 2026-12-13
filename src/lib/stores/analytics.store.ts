import { setAnalyticsContext } from '#lib/services/analytics.service.js';
import { coachStore } from '#lib/stores/coach.store.js';
import { localeStore } from '#lib/stores/locale.store.js';
import { squadStore } from '#lib/stores/squad.store.js';

// Analytics is always on. This module only pushes what other stores know (language, the squad
// joined, the squad coached) into the service, which imports no store; the layout imports it.
localeStore.subscribe((locale) => setAnalyticsContext({ locale }));
squadStore.subscribe((squad) => setAnalyticsContext({ athleteCode: squad?.code }));
coachStore.subscribe((session) => setAnalyticsContext({ coachCode: session?.code }));
