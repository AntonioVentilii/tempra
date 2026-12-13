// The closed vocabulary of product analytics. The event catalog itself (names and props)
// lives in `analytics.constants`, next to `Locale`, which some props need.

export type AnalyticsConsent = 'granted' | 'denied';

/** Who the device is acting as when the event happens. */
export type AnalyticsRole = 'coach' | 'athlete' | 'visitor';

export type AnalyticsPlatform = 'web' | 'ios' | 'android';

export type ScreenClass = 'phone' | 'tablet' | 'desktop';

/** Where the app was opened: a page, or a language share link (`/it`, `/en`, `/pt-br`). */
export type EntryPoint = 'home' | 'athlete' | 'coach' | 'share' | 'other';

/** Where a look was changed from (stage 2). */
export type LookChangeSource = 'offer' | 'button' | 'settings';
