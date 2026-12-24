// The closed vocabulary of product analytics. The event catalog itself (names and props)
// lives in `analytics.constants`, next to `Locale`, which some props need.

// The three lists below are mirrored by the checks on `analytics_events` in the migration;
// `src/tests/analytics.test.ts` fails if the two drift apart.

/** Who the device is acting as when the event happens. */
export const ANALYTICS_ROLES = ['coach', 'athlete', 'visitor'] as const;
export type AnalyticsRole = (typeof ANALYTICS_ROLES)[number];

export const ANALYTICS_PLATFORMS = ['web', 'ios', 'android'] as const;
export type AnalyticsPlatform = (typeof ANALYTICS_PLATFORMS)[number];

export const SCREEN_CLASSES = ['phone', 'tablet', 'desktop'] as const;
export type ScreenClass = (typeof SCREEN_CLASSES)[number];

/** Where the app was opened: a page, or a language share link (`/it`, `/en`, `/pt-br`). */
export type EntryPoint = 'home' | 'athlete' | 'coach' | 'share' | 'other';

/** Where a look was changed from (stage 2). */
export type LookChangeSource = 'offer' | 'button' | 'settings';
