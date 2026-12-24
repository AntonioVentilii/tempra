import { HANDLE_PATTERN, LOGGED_QUESTIONS } from '#lib/constants/account.constants.js';
import {
	NATIVE_SIGN_IN_PROVIDERS,
	type NativeSignInProvider,
	type Profile,
	type ProviderAvailability,
	type ProviderState,
	type SignIn,
	type SignInProvider
} from '#lib/types/account.js';
import type { I18nKey } from '#lib/utils/i18n.utils.js';
import type { CoachSession } from '#lib/types/config.js';
import { isNullish } from '#lib/utils/nullish.utils.js';

/** A handle as typed, the way it is stored: no spaces around, lower case. */
export const normaliseHandle = (typed: string): string => typed.trim().toLowerCase();

/** Whether a stored handle has the allowed shape. */
export const isValidHandle = (handle: string): boolean => HANDLE_PATTERN.test(handle);

/** The name the squad knows the person by: the display name, else the handle, as `squad_people` reads it. */
export const profileName = ({ displayName, handle }: Profile): string => displayName ?? handle;

/** Whether a provider can be used, from the availability read so far (`undefined`: not yet). */
export const providerState = ({
	providers,
	provider
}: {
	providers: ProviderAvailability | undefined;
	provider: SignInProvider;
}): ProviderState => (isNullish(providers) ? 'unknown' : providers[provider] ? 'on' : 'soon');

/**
 * The provider, when it signs in through the phone's own sign-in on this platform (Capacitor's name
 * for it): only in the apps, and only a provider that has one. Otherwise nothing, and the provider
 * is reached by leaving for its page, as always on the web.
 */
export const nativeSignIn = ({
	provider,
	platform
}: {
	provider: SignInProvider;
	platform: string;
}): NativeSignInProvider | undefined =>
	platform === 'web' ? undefined : NATIVE_SIGN_IN_PROVIDERS.find((native) => native === provider);

// Supabase's `error_code` on a provider's return, for the failures that have words of their own.
const PROVIDER_RETURN_ERRORS: Readonly<Record<string, I18nKey>> = {
	identity_already_exists: 'account.error.linked.elsewhere'
};

/** What to say for a provider's return with `?error=…`: by its `error_code`, else the general failure. */
export const providerReturnError = (errorCode: string | null): I18nKey =>
	PROVIDER_RETURN_ERRORS[errorCode ?? ''] ?? 'account.error.provider';

/** The user id of who is signed in, or `undefined` while nobody is (or it is not known yet). */
export const signedInUserId = (signIn: SignIn): string | undefined =>
	signIn.status === 'signed-in' ? signIn.userId : undefined;

/**
 * The coach's squad on this device, as it may be shown: one opened with an account only while that
 * account is signed in (or may still be: `pending`), so signing out or switching account never leaves a
 * squad the person can no longer reach.
 */
export const reachableCoachSession = ({
	session,
	signIn,
	pending
}: {
	session: CoachSession | undefined;
	signIn: SignIn;
	/** Who is signed in is still to be known (`signInPendingStore`). */
	pending: boolean;
}): CoachSession | undefined =>
	isNullish(session?.account) || pending || signedInUserId(signIn) === session.account
		? session
		: undefined;

/** A logged question as the database records what was shown: its catalog key and its version. */
export const shownQuestion = (key: keyof typeof LOGGED_QUESTIONS): string =>
	`${key}@${LOGGED_QUESTIONS[key]}`;
