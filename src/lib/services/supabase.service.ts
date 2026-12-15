import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '#lib/constants/supabase.constants.js';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | undefined;
let anonymousClient: SupabaseClient | undefined;

/**
 * Lazily created so prerendering never opens a connection. The session of a signed-in person is
 * kept on the device.
 */
export const supabase = (): SupabaseClient =>
	(client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
		auth: {
			persistSession: true,
			// Refreshed only while someone is signed in (account.service), and a provider's return is
			// read only on /account: pages nobody signs in on do no auth work.
			autoRefreshToken: false,
			detectSessionInUrl: false,
			flowType: 'pkce'
		}
	}));

/**
 * For calls that must never carry who is signed in (usage statistics). With no token of its own
 * it sends the publishable key alone, and supabase-js builds no auth client for it.
 */
export const anonymousSupabase = (): SupabaseClient =>
	(anonymousClient ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
		accessToken: () => Promise.resolve(null)
	}));

/** Every call's failure the same way: the error's message, thrown. */
export const throwIfError = (error: { message: string } | null) => {
	if (error) {
		throw new Error(error.message);
	}
};
