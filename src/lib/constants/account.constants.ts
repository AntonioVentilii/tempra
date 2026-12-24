import type { I18nKey } from '#lib/constants/messages/it.js';
import type { SignInProvider } from '#lib/types/account.js';

/** A handle: lowercase letters, digits, dots or underscores. Mirrored in the profiles migration. */
export const HANDLE_MIN = 3;
export const HANDLE_MAX = 20;
export const HANDLE_PATTERN = new RegExp(`^[a-z0-9_.]{${HANDLE_MIN},${HANDLE_MAX}}$`);

/**
 * Digits in the sign-in code the e-mail carries: Supabase's "Email OTP length" (Authentication →
 * Sign In / Providers → Email), printed by the e-mail templates as `{{ .Token }}`. The code lasts
 * 10 minutes ("Email OTP expiration").
 */
export const EMAIL_CODE_LENGTH = 8;

/** Longest name a person goes by, as the profiles migration checks it. */
export const DISPLAY_NAME_MAX = 40;

/** How each provider is named on screen: a brand, the same in every language. */
export const PROVIDER_NAMES: Readonly<Record<SignInProvider, string>> = {
	apple: 'Apple',
	google: 'Google'
};

/**
 * Google OAuth client ids of the Google Cloud project `tempra-training`: public, not secrets. The
 * web client is the one Supabase's Google provider uses, and the audience the apps ask Google's own
 * sign-in for. The iOS client lets the iOS app ask; its reversed form is the URL scheme in
 * `ios/App/App/Info.plist`, which iOS reads before any of this code runs. The Android client has no
 * id to send: Google knows the app by its package and the SHA-1 of the key that signed it.
 */
export const GOOGLE_WEB_CLIENT_ID =
	'702656720332-7uqof0gentlg57hc6nuu22cg2mpg5qsu.apps.googleusercontent.com';
export const GOOGLE_IOS_CLIENT_ID =
	'702656720332-91clllbkseihes4k0uabm1t960f6o29l.apps.googleusercontent.com';

/**
 * The questions whose answers the database logs, with the version of their text: a new wording is a
 * new version. The log keeps `key@version`, which `check_shown` in the migrations accepts.
 */
export const LOGGED_QUESTIONS = {
	'invite.history': 1,
	'account.coach.history': 1
} as const satisfies Partial<Record<I18nKey, number>>;
