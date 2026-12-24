import {
	accountOnDevice,
	getProviderAvailability,
	watchSignIn
} from '#lib/services/account.service.js';
import type { ProviderAvailability, SignIn } from '#lib/types/account.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { readLocal, removeLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { derived, readable, writable } from 'svelte/store';

/**
 * Who is signed in on this device. The auth work starts with the first page that reads it and
 * stops with the last, so pages that never ask do none.
 */
export const signInStore = readable<SignIn>({ status: 'unknown' }, (set) => watchSignIn(set));

/**
 * Whether who is signed in is still to be known: not read yet, or an account on the device whose
 * session only the signal can bring back. What belongs to that account waits instead of going.
 */
export const signInPendingStore = derived(
	signInStore,
	({ status }) => status === 'unknown' || (status === 'signed-out' && nonNullish(accountOnDevice()))
);

// Project-wide and nearly never changed: read once per app load; a failed read is tried again on
// the next page that asks.
let availability: Promise<ProviderAvailability> | undefined;

/**
 * Which providers are switched on, read when a page first asks. `undefined` until then, and while
 * it cannot be read: the provider buttons wait, the e-mail code does not.
 */
export const providersStore = readable<ProviderAvailability | undefined>(undefined, (set) => {
	(availability ??= getProviderAvailability()).then(set, () => {
		availability = undefined;
	});
});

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
