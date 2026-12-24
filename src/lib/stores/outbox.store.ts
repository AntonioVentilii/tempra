import { currentUserId } from '#lib/services/account.service.js';
import { submitResult } from '#lib/services/squad.service.js';
import { blockSaved } from '#lib/stores/results.store.js';
import type { OutgoingResult } from '#lib/types/result.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import { storedList } from '#lib/utils/storage.utils.js';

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

/** An account deleted: the blocks it played and could not send yet go with it. */
export const forgetQueuedOf = (account: string) =>
	outboxStore.remove(outboxStore.items().filter((item) => item.account === account));

// Whether a block leaves the queue: stored by the server, or for a squad the coach deleted, which
// will never accept it. Anything else (offline) keeps it for the next try.
const deliver = async (item: OutgoingResult): Promise<'sent' | 'dropped' | 'kept'> => {
	try {
		await submitResult(item);

		return 'sent';
	} catch (err: unknown) {
		return err instanceof Error && err.message === UNKNOWN_SQUAD ? 'dropped' : 'kept';
	}
};

let flushing = false;

/**
 * Sends queued results in order; stops at the first failure so order is kept, except for a deleted
 * squad. A block played with an account waits while another account, or none, is signed in, so it
 * is never counted for someone else.
 */
export const flushOutbox = async (): Promise<void> => {
	if (flushing) {
		return;
	}

	flushing = true;
	let sent = false;

	try {
		const signedIn = await currentUserId();
		const sendable = (item: OutgoingResult) => isNullish(item.account) || item.account === signedIn;

		for (;;) {
			const head = outboxStore.items().find(sendable);

			if (isNullish(head)) {
				break;
			}

			const outcome = await deliver(head);

			if (outcome === 'kept') {
				break;
			}

			if (outcome === 'sent') {
				sent = true;
			}

			// Removed by identity: a block that ended while this one was in flight stays queued.
			outboxStore.remove([head]);
		}
	} finally {
		flushing = false;
	}

	if (sent) {
		blockSaved();
	}
};
