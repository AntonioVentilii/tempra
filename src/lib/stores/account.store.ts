import { watchSignIn } from '#lib/services/account.service.js';
import type { SignIn } from '#lib/types/account.js';
import { readable } from 'svelte/store';

/**
 * Who is signed in on this device. The auth work starts with the first page that reads it and
 * stops with the last, so pages that never ask do none.
 */
export const signInStore = readable<SignIn>({ status: 'unknown' }, (set) => watchSignIn(set));
