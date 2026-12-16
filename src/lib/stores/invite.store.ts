import { readLocal, removeLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { writable } from 'svelte/store';

const KEY = 'invite.pending';

/** The link of someone who left it to sign in or choose a name: the account page sends them back. */
export const pendingInviteStore = writable<string | undefined>(readLocal<string>(KEY));

export const setPendingInvite = (token: string) => {
	writeLocal(KEY, token);
	pendingInviteStore.set(token);
};

export const clearPendingInvite = () => {
	removeLocal(KEY);
	pendingInviteStore.set(undefined);
};
