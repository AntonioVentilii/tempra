import { currentUserId } from '#lib/services/account.service.js';
import { submitResult } from '#lib/services/squad.service.js';
import { blockSaved } from '#lib/stores/results.store.js';
import type { OutgoingResult } from '#lib/types/result.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { storedList } from '#lib/utils/storage.utils.js';

const KEY = 'outbox';
const UNKNOWN_SQUAD = 'unknown squad';

/** Results that could not reach the server yet. Flushed on load and when the device comes back online. */
export const outboxStore = storedList<OutgoingResult>({ key: KEY });

export const queueResult = (item: OutgoingResult) => outboxStore.push(item);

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

			const outcome = await deliver(head);

			if (outcome === 'kept') {
				break;
			}

			if (outcome === 'sent') {
				sent++;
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
