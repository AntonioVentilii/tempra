import { submitResult } from '#lib/services/squad.service.js';
import { blockSaved } from '#lib/stores/results.store.js';
import type { BlockResult } from '#lib/types/result.js';
import { storedList } from '#lib/utils/storage.utils.js';

const KEY = 'outbox';
const UNKNOWN_SQUAD = 'unknown squad';

interface QueuedResult {
	code: string;
	result: BlockResult;
}

/** Results that could not reach the server yet. Flushed on load and when the device comes back online. */
export const outboxStore = storedList<QueuedResult>({ key: KEY });

export const queueResult = (item: QueuedResult) => outboxStore.push(item);

let flushing = false;

/** Sends queued results in order; stops at the first failure so order is kept, except for a deleted squad. Returns how many were sent. */
export const flushOutbox = async (): Promise<number> => {
	if (flushing) {
		return 0;
	}

	flushing = true;
	let sent = 0;

	try {
		while (outboxStore.items().length > 0) {
			const [head] = outboxStore.items();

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
