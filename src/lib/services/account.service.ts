import { supabase, throwIfError } from '#lib/services/supabase.service.js';
import type { Profile, ProfileRow, SignIn, SignInProvider } from '#lib/types/account.js';
import { isNullish } from '#lib/utils/nullish.utils.js';

/** Sends a sign-in code to the address; the first code for an address creates its account. */
export const sendEmailCode = async ({ email }: { email: string }) =>
	throwIfError((await supabase().auth.signInWithOtp({ email })).error);

export const verifyEmailCode = async ({ email, code }: { email: string; code: string }) =>
	throwIfError((await supabase().auth.verifyOtp({ email, token: code, type: 'email' })).error);

// Where a provider sends the person back. The apps will need their own link here (native sign-in).
const providerReturnUrl = () => `${location.origin}/account`;

/** Leaves for the provider's page; it comes back to `/account?code=…`, see `completeProviderReturn`. */
export const signInWith = async ({ provider }: { provider: SignInProvider }) =>
	throwIfError(
		(
			await supabase().auth.signInWithOAuth({
				provider,
				options: { redirectTo: providerReturnUrl() }
			})
		).error
	);

/** Back from a provider: trades the `code` in the address for the session (PKCE). */
export const completeProviderReturn = async ({ code }: { code: string }) =>
	throwIfError((await supabase().auth.exchangeCodeForSession(code)).error);

export const signOut = async () => throwIfError((await supabase().auth.signOut()).error);

/**
 * Deletes the signed-in person's account for good (`delete_my_account`), then forgets the session on
 * this device only: the server already dropped it with the person.
 */
export const deleteMyAccount = async () => {
	throwIfError((await supabase().rpc('delete_my_account')).error);
	throwIfError((await supabase().auth.signOut({ scope: 'local' })).error);
};

/**
 * Calls back with who is signed in, now and whenever that person changes, until the returned
 * stop. A token refresh or a return to the tab brings the same person and calls nothing. The
 * session is refreshed only while someone is signed in.
 */
export const watchSignIn = (onChange: (signIn: SignIn) => void) => {
	let current: string | undefined;
	const { data } = supabase().auth.onAuthStateChange((_event, session) => {
		const userId = session?.user.id ?? '';

		if (userId === current) {
			return;
		}

		current = userId;

		if (isNullish(session)) {
			void supabase().auth.stopAutoRefresh();
			onChange({ status: 'signed-out' });

			return;
		}

		void supabase().auth.startAutoRefresh();
		onChange({ status: 'signed-in', userId, email: session.user.email });
	});

	return () => {
		data.subscription.unsubscribe();
		void supabase().auth.stopAutoRefresh();
	};
};

export const getMyProfile = async (): Promise<Profile | undefined> => {
	const { data, error } = await supabase().rpc('my_profile');
	throwIfError(error);
	const row = ((data ?? []) as ProfileRow[]).at(0);

	return isNullish(row)
		? undefined
		: {
				handle: row.handle,
				displayName: row.display_name ?? undefined,
				birthYear: row.birth_year ?? undefined
			};
};

export const saveProfile = async ({ handle, displayName, birthYear }: Profile) =>
	throwIfError(
		(
			await supabase().rpc('save_profile', {
				p_handle: handle,
				p_display_name: displayName ?? null,
				p_birth_year: birthYear ?? null
			})
		).error
	);
