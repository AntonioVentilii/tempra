import { getMyProgress } from '#lib/services/squad.service.js';
import { signInStore } from '#lib/stores/account.store.js';
import type { Difficulty } from '#lib/types/config.js';
import type { AthleteProgress, BlockResult } from '#lib/types/result.js';
import { signedInUserId } from '#lib/utils/account.utils.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { deviceProgressOf, progressKeyOf, withBlock } from '#lib/utils/progress.utils.js';
import { untilRead } from '#lib/utils/retry.utils.js';
import { readLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { derived, writable } from 'svelte/store';

const KEY = 'results';
const PROGRESS_KEY = 'progress';
const ADAPT_KEY = 'adapt';
const MAX_LOCAL_RESULTS = 200;

// Kept before the streak was: an athlete's entry may lack its day and streak (`deviceProgressOf`).
type ProgressMap = Record<string, Partial<AthleteProgress>>;

/** Local history: the athlete's own blocks, kept on the device even when offline. */
export const resultsStore = writable<BlockResult[]>(readLocal<BlockResult[]>(KEY) ?? []);

/**
 * Each athlete's progress on this device, by squad and name (`progressKeyOf`): it counts every
 * block played here, also those the history has dropped past its cap, so level and record never
 * fall. Read it with `deviceProgressOf`, which fills in from the device's history what it lacks.
 * Someone signed in reads theirs from the server instead (`accountProgressStore`); this stays as
 * the device's copy, and for whoever plays without an account.
 */
export const progressStore = writable<ProgressMap>(readLocal<ProgressMap>(PROGRESS_KEY) ?? {});

export const addResult = ({ result, code }: { result: BlockResult; code: string }) => {
	let earlier: BlockResult[] = [];
	resultsStore.update((list) => {
		earlier = list.filter(({ athlete }) => athlete === result.athlete);
		const next = [result, ...list].slice(0, MAX_LOCAL_RESULTS);
		writeLocal(KEY, next);

		return next;
	});
	progressStore.update((progress) => {
		const key = progressKeyOf({ code, athlete: result.athlete });
		const next = {
			...progress,
			[key]: withBlock(deviceProgressOf({ stored: progress[key], blocks: earlier }), result)
		};
		writeLocal(PROGRESS_KEY, next);

		return next;
	});
};

const savedBlocks = writable(0);

/** A block reached the server: the signed-in person's progress is read again. */
export const blockSaved = () => savedBlocks.update((count) => count + 1);

// Whose progress the store holds, so a new person never sees the last one's while theirs loads.
let readFor: string | undefined;

/**
 * The signed-in person's progress, wherever they played, read from the server when they sign in
 * and after every block saved; `undefined` while nobody is signed in and until the first read. A
 * read that fails keeps what is shown and is tried again; a late answer for another person is dropped.
 */
export const accountProgressStore = derived<
	[typeof signInStore, typeof savedBlocks],
	AthleteProgress | undefined
>(
	[signInStore, savedBlocks],
	([signIn], set) => {
		const userId = signedInUserId(signIn);

		if (userId !== readFor) {
			readFor = userId;
			set(undefined);
		}

		if (isNullish(userId)) {
			return;
		}

		let current = true;
		const stop = untilRead({
			read: async () => {
				const progress = await getMyProgress();

				if (current) {
					set(progress);
				}
			}
		});

		return () => {
			current = false;
			stop();
		};
	},
	undefined
);

type AdaptMap = Record<string, Difficulty>;

export const readAdaptedDifficulty = ({ athlete }: { athlete: string }): Difficulty | undefined =>
	readLocal<AdaptMap>(ADAPT_KEY)?.[athlete];

export const writeAdaptedDifficulty = ({
	athlete,
	difficulty
}: {
	athlete: string;
	difficulty: Difficulty;
}) => {
	writeLocal(ADAPT_KEY, { ...(readLocal<AdaptMap>(ADAPT_KEY) ?? {}), [athlete]: difficulty });
};
