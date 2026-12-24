import { currentUserId } from '#lib/services/account.service.js';
import { submitResult } from '#lib/services/squad.service.js';
import { signInStore } from '#lib/stores/account.store.js';
import { accountProgressStore, blockSaved } from '#lib/stores/results.store.js';
import type { OutgoingResult } from '#lib/types/result.js';
import { signedInUserId } from '#lib/utils/account.utils.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import { withBlock } from '#lib/utils/progress.utils.js';
import { storedList } from '#lib/utils/storage.utils.js';
import { derived } from 'svelte/store';

const KEY = 'outbox';
const UNKNOWN_SQUAD = 'unknown squad';

/** Results that could not reach the server yet. Flushed on load and when the device comes back online. */
export const outboxStore = storedList<OutgoingResult>({ key: KEY });

/**
 * Sends a block just played and answers whether it went; otherwise it waits in the outbox. Queued
 * before it is sent: with no signal the session alone can take half a minute to give up, and closing
 * the app meanwhile must not lose the block.
 */
export const sendResult = async (item: OutgoingResult): Promise<boolean> => {
	outboxStore.push(item);

	try {
		// With no session Supabase would store it as nobody's: it waits for its account instead.
		if (nonNullish(item.account) && (await currentUserId()) !== item.account) {
			return false;
		}

		await submitResult(item);
	} catch {
		return false;
	}

	outboxStore.remove([item]);
	blockSaved();

	return true;
};

/**
 * The signed-in person's progress with the blocks of theirs still waiting here, which the server
 * has not counted yet: offline, two blocks in a row must not both be a record.
 */
export const accountProgressWithWaitingStore = derived(
	[accountProgressStore, outboxStore, signInStore],
	([progress, waiting, signIn]) =>
		isNullish(progress)
			? undefined
			: waiting
					.filter(({ account }) => nonNullish(account) && account === signedInUserId(signIn))
					.reduce((sum, { result }) => withBlock(sum, result), progress)
);

/** An account deleted: the blocks it played and could not send yet go with it. */
export const forgetQueuedOf = (account: string) =>
	outboxStore.remove(outboxStore.items().filter((item) => item.account === account));

let flushing = false;

/**
 * Sends queued results in order; stops at the first failure so order is kept, except for a deleted
 * squad. A block played with an account waits while another account, or none, is signed in, so it
 * is never counted for someone else. Returns how many were sent.
 */
export const flushOutbox = async (): Promise<number> => {
	if (flushing) {
		return 0;
	}

	flushing = true;
	let sent = 0;

	try {
		const signedIn = await currentUserId();
		const sendable = (item: OutgoingResult) => isNullish(item.account) || item.account === signedIn;

		for (;;) {
			const head = outboxStore.items().find(sendable);

			if (isNullish(head)) {
				break;
			}

			try {
				await submitResult(head);
				sent++;
			} catch (err: unknown) {
				// A squad the coach deleted will never accept it: drop it instead of retrying forever.
				if (!(err instanceof Error) || err.message !== UNKNOWN_SQUAD) {
					break;
				}
			}

			// Removed by identity: a block that ended while this one was in flight stays queued.
			outboxStore.remove([head]);
		}
	} finally {
		flushing = false;
	}

	if (sent > 0) {
		blockSaved();
	}

	return sent;
};
