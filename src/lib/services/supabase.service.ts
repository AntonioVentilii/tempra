import { STORAGE_PREFIX } from '#lib/constants/storage.constants.js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '#lib/constants/supabase.constants.js';
import {
	createClient,
	type SupabaseClient,
	type SupabaseClientOptions
} from '@supabase/supabase-js';

type AuthOptions = SupabaseClientOptions<'public'>['auth'];

const create = (auth: AuthOptions) =>
	createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth });

let client: SupabaseClient | undefined;
let anonymousClient: SupabaseClient | undefined;

/**
 * Lazily created so prerendering never opens a connection. The session of a signed-in person is
 * kept on the device.
 */
export const supabase = (): SupabaseClient =>
	(client ??= create({
		persistSession: true,
		// Refreshed only while someone is signed in (account.service), and a provider's return is
		// read only on /account: pages nobody signs in on do no auth work.
		autoRefreshToken: false,
		detectSessionInUrl: false,
		flowType: 'pkce'
	}));

/**
 * For calls that must never carry who is signed in (usage statistics): it holds no session, so
 * its requests go with the publishable key alone. Its own storage key keeps it apart from
 * `supabase()`'s session.
 */
export const anonymousSupabase = (): SupabaseClient =>
	(anonymousClient ??= create({
		persistSession: false,
		autoRefreshToken: false,
		detectSessionInUrl: false,
		storageKey: `${STORAGE_PREFIX}anonymous`
	}));

/** Every call's failure the same way: the error's message, thrown. */
export const throwIfError = (error: { message: string } | null) => {
	if (error) {
		throw new Error(error.message);
	}
};
