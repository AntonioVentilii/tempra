import type { Difficulty } from '#lib/types/config.js';
import type { AthleteProgress, BlockResult } from '#lib/types/result.js';
import { withAthleteBlock } from '#lib/utils/progress.utils.js';
import { readLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { writable } from 'svelte/store';

const KEY = 'results';
const PROGRESS_KEY = 'progress';
const ADAPT_KEY = 'adapt';
const MAX_LOCAL_RESULTS = 200;

type ProgressMap = Record<string, AthleteProgress>;

const savedResults = readLocal<BlockResult[]>(KEY) ?? [];

/** Local history: the athlete's own blocks, kept on the device even when offline. */
export const resultsStore = writable<BlockResult[]>(savedResults);

/**
 * Each athlete's progress on this device, by name (the same name in another squad continues it): it counts every block played here, also
 * those the history has dropped past its cap, so level and record never fall. A device from
 * before it existed starts from the blocks it kept. Temporary until accounts: then the
 * progress comes from the server, for the athlete wherever they play.
 */
export const progressStore = writable<ProgressMap>(
	readLocal<ProgressMap>(PROGRESS_KEY) ?? savedResults.reduce(withAthleteBlock, {})
);

export const addResult = (result: BlockResult) => {
	resultsStore.update((list) => {
		const next = [result, ...list].slice(0, MAX_LOCAL_RESULTS);
		writeLocal(KEY, next);

		return next;
	});
	progressStore.update((progress) => {
		const next = withAthleteBlock(progress, result);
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
