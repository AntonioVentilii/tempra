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

type Delivery = 'sent' | 'dropped' | 'kept';

/** Results that could not reach the server yet; `flushOutbox` says when they go. */
export const outboxStore = storedList<OutgoingResult>({ key: KEY });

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

// Whether a block leaves the queue: stored by the server, or for a squad the coach deleted, which
// will never accept it. Anything else (offline) keeps it for the next try.
const deliver = async (item: OutgoingResult): Promise<Delivery> => {
	try {
		await submitResult(item);

		return 'sent';
	} catch (err: unknown) {
		return err instanceof Error && err.message === UNKNOWN_SQUAD ? 'dropped' : 'kept';
	}
};

/**
 * Sends a block just played and answers what became of it. Queued before it is sent: with no signal
 * the session alone can take half a minute to give up, and closing the app meanwhile must not lose
 * the block.
 */
export const sendResult = async (item: OutgoingResult): Promise<Delivery> => {
	outboxStore.push(item);

	// With no session Supabase would store it as nobody's: it waits for its account instead.
	const outcome =
		isNullish(item.account) || (await currentUserId()) === item.account
			? await deliver(item)
			: 'kept';

	if (outcome !== 'kept') {
		outboxStore.remove([item]);
	}

	if (outcome === 'sent') {
		blockSaved();
	}

	return outcome;
};

let flushing = false;

/**
 * Sends queued results in order; stops at the first failure so order is kept, except for a deleted
 * squad. A block played with an account waits while another account, or none, is signed in, so it
 * is never counted for someone else. Called on load, on `online`, once the person is signed in again
 * and whenever the server answers a read of the squad, since `online` alone may never come.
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
