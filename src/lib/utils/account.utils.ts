import { HANDLE_PATTERN } from '#lib/constants/account.constants.js';
import type { SignIn } from '#lib/types/account.js';
import type { CoachSession } from '#lib/types/config.js';
import { isNullish } from '#lib/utils/nullish.utils.js';

/** A handle as typed, the way it is stored: no spaces around, lower case. */
export const normaliseHandle = (typed: string): string => typed.trim().toLowerCase();

/** Whether a stored handle has the allowed shape. */
export const isValidHandle = (handle: string): boolean => HANDLE_PATTERN.test(handle);

/** The user id of who is signed in, or `undefined` while nobody is (or it is not known yet). */
export const signedInUserId = (signIn: SignIn): string | undefined =>
	signIn.status === 'signed-in' ? signIn.userId : undefined;

/**
 * The coach's squad on this device, as it may be shown: one opened with an account only while that
 * account is signed in (or still being read), so signing out or switching account never leaves a
 * squad the person can no longer reach.
 */
export const reachableCoachSession = ({
	session,
	signIn
}: {
	session: CoachSession | undefined;
	signIn: SignIn;
}): CoachSession | undefined =>
	isNullish(session?.account) ||
	signIn.status === 'unknown' ||
	signedInUserId(signIn) === session.account
		? session
		: undefined;
