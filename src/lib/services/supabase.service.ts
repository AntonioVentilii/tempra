import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '#lib/constants/supabase.constants.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | undefined;

/**
 * Lazily created so prerendering never opens a connection. The session of a signed-in person is
 * kept on the device.
 */
export const supabase = (): SupabaseClient => {
	if (isNullish(client)) {
		client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
			auth: {
				persistSession: true,
				// Refreshed only while someone is signed in (account.service), and a provider's return is
				// read only on /account: pages nobody signs in on do no auth work.
				autoRefreshToken: false,
				detectSessionInUrl: false,
				flowType: 'pkce'
			}
		});
	}

	return client;
};

/** Every call's failure the same way: the error's message, thrown. */
export const throwIfError = (error: { message: string } | null) => {
	if (error) {
		throw new Error(error.message);
	}
};

/** Calls a function that answers with one row: its failure, or no row at all, thrown. */
export const rpcRow = async <Row>(fn: string, args: Record<string, unknown>): Promise<Row> => {
	const { data, error } = await supabase().rpc(fn, args);
	throwIfError(error);
	const row = (data as Row[] | null)?.at(0);

	if (isNullish(row)) {
		throw new Error(`${fn} returned no row`);
	}

	return row;
};
