import type { Difficulty } from '#lib/types/config.js';
import type { AthleteProgress, BlockResult } from '#lib/types/result.js';
import { progressKeyOf, progressOf, withBlock } from '#lib/utils/progress.utils.js';
import { readLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { writable } from 'svelte/store';

const KEY = 'results';
const PROGRESS_KEY = 'progress';
const ADAPT_KEY = 'adapt';
const MAX_LOCAL_RESULTS = 200;

type ProgressMap = Record<string, AthleteProgress>;

/** Local history: the athlete's own blocks, kept on the device even when offline. */
export const resultsStore = writable<BlockResult[]>(readLocal<BlockResult[]>(KEY) ?? []);

/**
 * Each athlete's progress on this device, by squad and name (`progressKeyOf`): it counts every
 * block played here, also those the history has dropped past its cap, so level and record never
 * fall. Until an athlete's first block after it existed, their progress is what the device's
 * history adds up to. Temporary until accounts: then progress comes from the server, for the
 * person wherever they play.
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
		const next = { ...progress, [key]: withBlock(progress[key] ?? progressOf(earlier), result) };
		writeLocal(PROGRESS_KEY, next);

		return next;
	});
};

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
