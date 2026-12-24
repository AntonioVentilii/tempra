import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '#lib/constants/supabase.constants.js';
import { googleIdToken } from '#lib/services/google-sign-in.service.js';
import { supabase, throwIfError } from '#lib/services/supabase.service.js';
import {
	SIGN_IN_PROVIDERS,
	type Connection,
	type Connections,
	type NativeSignInProvider,
	type Profile,
	type ProfileRow,
	type ProviderAvailability,
	type SignIn,
	type SignInProvider
} from '#lib/types/account.js';
import { nativeSignIn } from '#lib/utils/account.utils.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import { createNonce } from '#lib/utils/random.utils.js';
import { readLocal, removeLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { Capacitor } from '@capacitor/core';
import type { UserIdentity } from '@supabase/supabase-js';

/** Sends a sign-in code to the address; the first code for an address creates its account. */
export const sendEmailCode = async ({ email }: { email: string }) =>
	throwIfError((await supabase().auth.signInWithOtp({ email })).error);

export const verifyEmailCode = async ({ email, code }: { email: string; code: string }) =>
	throwIfError((await supabase().auth.verifyOtp({ email, token: code, type: 'email' })).error);

// Where a provider sends the person back, to sign in or to tie it, on the web.
const providerOptions = (provider: SignInProvider) => ({
	provider,
	options: { redirectTo: `${location.origin}/account` }
});

// The phone's own sign-in of each provider that has one.
const NATIVE_ID_TOKEN: Readonly<
	Record<NativeSignInProvider, (request: { nonce: string }) => Promise<string>>
> = { google: googleIdToken };

const nativeProvider = (provider: SignInProvider) =>
	nativeSignIn({ provider, platform: Capacitor.getPlatform() });

/**
 * In the apps: an ID token from the phone's own sign-in, which Supabase takes to sign in or to tie
 * the provider without leaving the app. The provider is given the hashed nonce, Supabase the raw
 * one ("Skip nonce checks" stays off).
 */
const nativeCredentials = async (provider: NativeSignInProvider) => {
	const nonce = await createNonce();

	return {
		provider,
		token: await NATIVE_ID_TOKEN[provider]({ nonce: nonce.hashed }),
		nonce: nonce.raw
	};
};

/**
 * On the web, leaves for the provider's page; it comes back to `/account?code=…`, see
 * `completeProviderReturn`. In the apps, a provider with a sign-in of its own on the phone signs in
 * here and now.
 */
export const signInWith = async ({ provider }: { provider: SignInProvider }) => {
	const native = nativeProvider(provider);

	if (isNullish(native)) {
		throwIfError((await supabase().auth.signInWithOAuth(providerOptions(provider))).error);

		return;
	}

	throwIfError((await supabase().auth.signInWithIdToken(await nativeCredentials(native))).error);
};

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

/**
 * Ties a provider to the signed-in account: on the web by leaving for its page (it comes back like a
 * sign-in), in the apps here and now. There a failure is thrown with Supabase's error code, which
 * the page says as it says a provider's return (`providerReturnError`).
 */
export const linkProvider = async ({ provider }: { provider: SignInProvider }) => {
	const native = nativeProvider(provider);

	if (isNullish(native)) {
		throwIfError((await supabase().auth.linkIdentity(providerOptions(provider))).error);

		return;
	}

	const { error } = await supabase().auth.linkIdentity(await nativeCredentials(native));

	if (error) {
		throw new Error(error.code ?? error.message);
	}
};

// Supabase reads only the identity's id to untie it.
export const unlinkProvider = async ({ identityId }: Pick<Connection, 'identityId'>) =>
	throwIfError(
		(await supabase().auth.unlinkIdentity({ identity_id: identityId } as UserIdentity)).error
	);

/** Back from a provider: trades the `code` in the address for the session (PKCE). */
export const completeProviderReturn = async ({ code }: { code: string }) =>
	throwIfError((await supabase().auth.exchangeCodeForSession(code)).error);

export const signOut = async () => throwIfError((await supabase().auth.signOut()).error);

const HOLDER_KEY = 'account.holder';

/**
 * Whose account this device holds: the last person signed in, until they sign out. Offline, once
 * the session needs a refresh, Supabase reports nobody although the session is still here.
 */
export const accountOnDevice = (): string | undefined => readLocal<string>(HOLDER_KEY);

/** Who is signed in on this device right now, from the stored session; `undefined`: nobody. */
export const currentUserId = async (): Promise<string | undefined> =>
	(await supabase().auth.getSession()).data.session?.user.id;

/** Whether the device holds an account whose session cannot say so yet: offline, or just back. */
export const sessionPending = async (): Promise<boolean> =>
	nonNullish(accountOnDevice()) && isNullish(await currentUserId());

/**
 * Deletes the signed-in person's account for good (`delete_my_account`), then forgets the session on
 * this device only: the server already dropped it with the person, so whether it hears of this too
 * changes nothing.
 */
export const deleteMyAccount = async () => {
	throwIfError((await supabase().rpc('delete_my_account')).error);
	await supabase().auth.signOut({ scope: 'local' });
};

/**
 * Calls back with who is signed in, now and whenever that person changes, until the returned
 * stop. A token refresh or a return to the tab brings the same person and calls nothing. The
 * session is refreshed only while the device holds one.
 */
export const watchSignIn = (onChange: (signIn: SignIn) => void) => {
	let current: string | undefined;
	const { data } = supabase().auth.onAuthStateChange((event, session) => {
		const userId = session?.user.id ?? '';

		if (nonNullish(session)) {
			writeLocal(HOLDER_KEY, userId);
		} else if (event === 'SIGNED_OUT') {
			removeLocal(HOLDER_KEY);
			// Said even if nobody seemed to be in: a session that was only waiting for the signal has ended.
			current = undefined;
		} else {
			// Nobody at the start: with no error the session ended while no page was listening, and there
			// is none to wait for.
			void supabase()
				.auth.getSession()
				.then((found) => {
					if (isNullish(found.data.session) && isNullish(found.error)) {
						removeLocal(HOLDER_KEY);
						onChange({ status: 'signed-out' });
					}
				});
		}

		if (userId === current) {
			return;
		}

		current = userId;

		if (isNullish(session)) {
			// A session still on the device is tried again until the signal is back, and then says who
			// is in; with none there is nothing to refresh.
			if (isNullish(accountOnDevice())) {
				void supabase().auth.stopAutoRefresh();
			} else {
				void supabase().auth.startAutoRefresh();
			}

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
