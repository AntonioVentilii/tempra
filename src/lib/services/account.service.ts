import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '#lib/constants/supabase.constants.js';
import { supabase, throwIfError } from '#lib/services/supabase.service.js';
import {
	SIGN_IN_PROVIDERS,
	type Connection,
	type Connections,
	type Profile,
	type ProfileRow,
	type ProviderAvailability,
	type SignIn,
	type SignInProvider
} from '#lib/types/account.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import type { UserIdentity } from '@supabase/supabase-js';

/** Sends a sign-in code to the address; the first code for an address creates its account. */
export const sendEmailCode = async ({ email }: { email: string }) =>
	throwIfError((await supabase().auth.signInWithOtp({ email })).error);

export const verifyEmailCode = async ({ email, code }: { email: string; code: string }) =>
	throwIfError((await supabase().auth.verifyOtp({ email, token: code, type: 'email' })).error);

// Where a provider sends the person back, to sign in or to tie it. The apps will need their own
// link here (native sign-in).
const providerOptions = (provider: SignInProvider) => ({
	provider,
	options: { redirectTo: `${location.origin}/account` }
});

/** Leaves for the provider's page; it comes back to `/account?code=…`, see `completeProviderReturn`. */
export const signInWith = async ({ provider }: { provider: SignInProvider }) =>
	throwIfError((await supabase().auth.signInWithOAuth(providerOptions(provider))).error);

/**
 * Which providers the project has switched on, from Auth's public settings: a provider that is off
 * would answer its button with an error page.
 */
export const getProviderAvailability = async (): Promise<ProviderAvailability> => {
	const response = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
		headers: { apikey: SUPABASE_PUBLISHABLE_KEY }
	});

	if (!response.ok) {
		throw new Error(`auth settings answered ${response.status}`);
	}

	const { external } = (await response.json()) as { external?: Record<string, boolean> };

	return Object.fromEntries(
		SIGN_IN_PROVIDERS.map((provider) => [provider, external?.[provider] === true])
	) as ProviderAvailability;
};

const isSignInProvider = (name: string): name is SignInProvider =>
	(SIGN_IN_PROVIDERS as readonly string[]).includes(name);

/**
 * The providers tied to the signed-in account, read from the server (a tie made on another device
 * shows). One with the account's address ties itself.
 */
export const getMyConnections = async (): Promise<Connections> => {
	const { data, error } = await supabase().auth.getUserIdentities();
	throwIfError(error);
	const identities = data?.identities ?? [];

	return {
		linked: identities.flatMap(({ provider, identity_id, identity_data }) =>
			isSignInProvider(provider)
				? [{ provider, identityId: identity_id, email: identity_data?.email as string | undefined }]
				: []
		),
		canUnlink: identities.length > 1
	};
};

/** Leaves for the provider's page to tie it to the signed-in account; it comes back like a sign-in. */
export const linkProvider = async ({ provider }: { provider: SignInProvider }) =>
	throwIfError((await supabase().auth.linkIdentity(providerOptions(provider))).error);

// Supabase reads only the identity's id to untie it.
export const unlinkProvider = async ({ identityId }: Pick<Connection, 'identityId'>) =>
	throwIfError(
		(await supabase().auth.unlinkIdentity({ identity_id: identityId } as UserIdentity)).error
	);

/** Back from a provider: trades the `code` in the address for the session (PKCE). */
export const completeProviderReturn = async ({ code }: { code: string }) =>
	throwIfError((await supabase().auth.exchangeCodeForSession(code)).error);

export const signOut = async () => throwIfError((await supabase().auth.signOut()).error);

/** Who is signed in on this device right now, from the stored session; `undefined`: nobody. */
export const currentUserId = async (): Promise<string | undefined> =>
	(await supabase().auth.getSession()).data.session?.user.id;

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
