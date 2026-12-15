import type { SignInProvider } from '#lib/types/account.js';

/** A handle: 3 to 20 lowercase letters, digits, dots or underscores. Mirrored in the profiles migration. */
export const HANDLE_PATTERN = /^[a-z0-9_.]{3,20}$/;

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
