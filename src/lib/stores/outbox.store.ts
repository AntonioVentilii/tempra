import { submitResult } from '#lib/services/squad.service.js';
import type { BlockResult } from '#lib/types/result.js';
import { storedList } from '#lib/utils/storage.utils.js';
import { writable } from 'svelte/store';

const KEY = 'outbox';
const UNKNOWN_SQUAD = 'unknown squad';

interface QueuedResult {
	code: string;
	result: BlockResult;
}

const outbox = storedList<QueuedResult>({ key: KEY, onChange: (items) => outboxStore.set(items) });

/** Results that could not reach the server yet. Flushed on load and when the device comes back online. */
export const outboxStore = writable<QueuedResult[]>(outbox.items());

export const queueResult = (item: QueuedResult) => outbox.push(item);

let flushing = false;

/** Sends queued results in order; stops at the first failure so order is kept, except for a deleted squad. Returns how many were sent. */
export const flushOutbox = async (): Promise<number> => {
	if (flushing) {
		return 0;
	}

	flushing = true;
	let sent = 0;

	try {
		while (outbox.items().length > 0) {
			const [head] = outbox.items();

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
			outbox.remove([head]);
		}
	} finally {
		flushing = false;
	}

	return sent;
};
