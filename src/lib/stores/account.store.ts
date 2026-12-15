import { getProviderAvailability, watchSignIn } from '#lib/services/account.service.js';
import type { ProviderAvailability, SignIn } from '#lib/types/account.js';
import { readable } from 'svelte/store';

/**
 * Who is signed in on this device. The auth work starts with the first page that reads it and
 * stops with the last, so pages that never ask do none.
 */
export const signInStore = readable<SignIn>({ status: 'unknown' }, (set) => watchSignIn(set));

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
