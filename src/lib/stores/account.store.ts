import { getProviderAvailability, watchSignIn } from '#lib/services/account.service.js';
import type { ProviderAvailability, SignIn } from '#lib/types/account.js';
import { untilRead } from '#lib/utils/retry.utils.js';
import { readLocal, removeLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { readable, writable } from 'svelte/store';

/**
 * Who is signed in on this device. The auth work starts with the first page that reads it and
 * stops with the last, so pages that never ask do none.
 */
export const signInStore = readable<SignIn>({ status: 'unknown' }, (set) => watchSignIn(set));

// Project-wide and nearly never changed: read once per app load.
let availability: ProviderAvailability | undefined;

/**
 * Which providers are switched on, read when a page first asks and again until it works.
 * `undefined` until then: the provider buttons wait, the e-mail code does not.
 */
export const providersStore = readable<ProviderAvailability | undefined>(undefined, (set) =>
	untilRead({
		read: async () => {
			availability ??= await getProviderAvailability();
			set(availability);
		}
	})
);

const RETURN_KEY = 'account.return';

/**
 * The page someone left to sign in or choose a name (a squad's link): the account page sends them
 * back once both are done.
 */
export const returnToStore = writable<string | undefined>(readLocal<string>(RETURN_KEY));

export const setReturnTo = (path: string) => {
	writeLocal(RETURN_KEY, path);
	returnToStore.set(path);
};

export const clearReturnTo = () => {
	removeLocal(RETURN_KEY);
	returnToStore.set(undefined);
};
