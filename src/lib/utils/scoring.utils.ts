import type { Difficulty } from '#lib/types/config.js';
import type { BlockResult, GameStats } from '#lib/types/result.js';
import { isNullish } from '#lib/utils/nullish.utils.js';

export const POINTS_PER_CORRECT = 10;
export const PENALTY_PER_ERROR = 5;

/** Reaction-time window used to map speed onto a 0..1 scale. */
const RT_SLOW_MS = 2200;
const RT_FAST_MS = 400;

export const gameScore = ({
	correct,
	wrong,
	penalty
}: {
	correct: number;
	wrong: number;
	penalty: boolean;
}): number => Math.max(0, correct * POINTS_PER_CORRECT - (penalty ? wrong * PENALTY_PER_ERROR : 0));

const sum = (values: readonly number[]): number =>
	values.reduce((total, value) => total + value, 0);

/** The mean of some numbers, or 0 when there are none. */
export const meanOf = (values: readonly number[]): number =>
	values.length > 0 ? sum(values) / values.length : 0;

/** How many trials a block answered, right or wrong. */
export const trialsOf = (games: readonly GameStats[]): number =>
	sum(games.map(({ correct, wrong }) => correct + wrong));

export const accuracyOf = (games: readonly GameStats[]): number => {
	const trials = trialsOf(games);

	return trials > 0 ? sum(games.map(({ correct }) => correct)) / trials : 0;
};

export const meanRtOf = (games: readonly GameStats[]): number | null => {
	const rts = games.flatMap((g) => g.rts_ms);

	return rts.length > 0 ? Math.round(meanOf(rts)) : null;
};

/**
 * Tempra index: 0..100-ish composite of accuracy (60%) and speed (40%),
 * scaled by difficulty so a clean block at level 5 outranks one at level 1.
 */
export const tempraIndex = ({
	accuracy,
	meanRt,
	difficulty
}: {
	accuracy: number;
	meanRt: number | null;
	difficulty: Difficulty;
}): number => {
	const speed = isNullish(meanRt)
		? 0.5
		: Math.max(0, Math.min(1, (RT_SLOW_MS - meanRt) / (RT_SLOW_MS - RT_FAST_MS)));

	return Math.round((accuracy * 0.6 + speed * 0.4) * 100 * (0.8 + difficulty * 0.08));
};

/** The result of a finished block, from the games it played. */
export const blockResultOf = ({
	at,
	athlete,
	difficulty,
	games,
	durationMs
}: Pick<BlockResult, 'at' | 'athlete' | 'difficulty' | 'games'> & {
	durationMs: number;
}): BlockResult => {
	const accuracy = accuracyOf(games);
	const meanRt = meanRtOf(games);

	return {
		at,
		athlete,
		difficulty,
		score: sum(games.map(({ score }) => score)),
		accuracy,
		mean_rt_ms: meanRt,
		index: tempraIndex({ accuracy, meanRt, difficulty }),
		duration_ms: durationMs,
		games
	};
};

export const ADAPT_UP_ACCURACY = 0.9;
export const ADAPT_DOWN_ACCURACY = 0.6;

export type Verdict = 'high' | 'mid' | 'low';

/** How a block went, on the same thresholds auto-adapt uses to move the level. */
export const verdictOf = (accuracy: number): Verdict => {
	if (accuracy >= ADAPT_UP_ACCURACY) {
		return 'high';
	}

	return accuracy >= ADAPT_DOWN_ACCURACY ? 'mid' : 'low';
};

const INDEX_GOOD = 75;
const INDEX_FAIR = 50;

export type IndexBand = 'ok' | 'warn' | 'bad';

/** Where a Tempra index sits: good, fair or poor. */
export const indexBand = (index: number): IndexBand => {
	if (index >= INDEX_GOOD) {
		return 'ok';
	}

	return index >= INDEX_FAIR ? 'warn' : 'bad';
};

export const adaptDifficulty = ({
	current,
	accuracy
}: {
	current: Difficulty;
	accuracy: number;
}): Difficulty => {
	if (accuracy >= ADAPT_UP_ACCURACY) {
		return Math.min(5, current + 1) as Difficulty;
	}

	if (accuracy < ADAPT_DOWN_ACCURACY) {
		return Math.max(1, current - 1) as Difficulty;
	}

	return current;
};
