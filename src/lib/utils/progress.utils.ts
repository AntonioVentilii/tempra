import type { AthleteProgress, BlockResult } from '#lib/types/result.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import { verdictOf, type Verdict } from '#lib/utils/scoring.utils.js';
import { localDayOf } from '#lib/utils/time.utils.js';

// A look's rewards (level, streak, stars, records, the run of right answers). Level, record and
// streak come from the athlete's progress, which counts every block and never falls; stars and the
// run from a block and the game on screen.

/** XP to climb one level; a block earns its score in XP, so a level is a few good blocks. */
export const XP_PER_LEVEL = 500;

/** Stars for a block, on the verdict, so they follow the thresholds auto-adapt uses. */
const STARS: Record<Verdict, number> = { high: 3, mid: 2, low: 1 };

/** The most stars a block can earn. */
export const MAX_STARS = STARS.high;

export interface Level {
	/** From 1, one more every `XP_PER_LEVEL`. */
	level: number;
	/** XP earned inside this level, from 0 to `XP_PER_LEVEL` excluded. */
	xp: number;
}

/** Before the first block. */
export const NO_PROGRESS: AthleteProgress = {
	xp: 0,
	best: undefined,
	blocks: 0,
	day: undefined,
	streak: 0
};

/** The day `by` days after `day` (before it when negative), on the same calendar. */
const shiftDay = ({ day, by }: { day: string; by: number }): string => {
	const [year, month, date] = day.split('-').map(Number);

	return localDayOf(new Date(year, month - 1, date + by));
};

/**
 * The progress one more block adds: its score in XP, maybe a new best, one block more, and its
 * day: the day after the latest lengthens the streak, a later one starts it again, an earlier one
 * (a block sent late) leaves it. `count_block()` in the database does the same for a person.
 */
export const withBlock = (
	progress: AthleteProgress,
	{ score, index, at }: Pick<BlockResult, 'score' | 'index' | 'at'>
): AthleteProgress => {
	const day = localDayOf(new Date(at));

	return {
		xp: progress.xp + score,
		best: Math.max(progress.best ?? index, index),
		blocks: progress.blocks + 1,
		...daysAfter({ progress, day })
	};
};

// The latest day and the streak once a block of `day` counts.
const daysAfter = ({
	progress: { day: latest, streak },
	day
}: {
	progress: AthleteProgress;
	day: string;
}): Pick<AthleteProgress, 'day' | 'streak'> => {
	if (isNullish(latest)) {
		return { day, streak: 1 };
	}

	if (day <= latest) {
		return { day: latest, streak };
	}

	return { day, streak: day === shiftDay({ day: latest, by: 1 }) ? streak + 1 : 1 };
};

/** The progress a list of blocks adds up to, oldest first. */
export const progressOf = (
	blocks: readonly Pick<BlockResult, 'score' | 'index' | 'at'>[]
): AthleteProgress => blocks.reduce(withBlock, NO_PROGRESS);

/** Where a device keeps an athlete's progress: a name within a squad, as the server knows them. */
export const progressKeyOf = ({ code, athlete }: { code: string; athlete: string }): string =>
	`${code}:${athlete}`;

/**
 * An athlete's progress on a device: what it stored. The device's blocks (newest first) fill in an
 * athlete with nothing stored yet, and what was stored before the streak was kept.
 */
export const deviceProgressOf = ({
	stored,
	blocks
}: {
	stored: Partial<AthleteProgress> | undefined;
	blocks: readonly BlockResult[];
}): AthleteProgress =>
	nonNullish(stored?.streak)
		? { ...NO_PROGRESS, ...stored }
		: { ...progressOf([...blocks].reverse()), ...stored };

/** The level a total of XP reaches; a look that fills the XP bar step by step reads it at each step. */
export const levelAt = (total: number): Level => ({
	level: 1 + Math.floor(total / XP_PER_LEVEL),
	xp: total % XP_PER_LEVEL
});

/**
 * Days in a row with at least one block, up to `now`. A day with no block yet keeps the streak of
 * the day before: it breaks only once a whole day goes by without one.
 */
export const streakOf = ({ progress, now }: { progress: AthleteProgress; now: Date }): number => {
	const today = localDayOf(now);

	return progress.day === today || progress.day === shiftDay({ day: today, by: -1 })
		? progress.streak
		: 0;
};

/** Stars for a block's accuracy, from 1 to `MAX_STARS`. */
export const starsOf = (accuracy: number): number => STARS[verdictOf(accuracy)];

/** Whether a block beats the best so far; the first block sets the first record. */
export const isNewBest = ({ index, best }: { index: number; best: number | undefined }): boolean =>
	isNullish(best) || index > best;

/** A run of right answers is worth showing from this many in a row: one alone is a trial. */
export const RUN_SHOWN_FROM = 2;

/** The run of right answers after one more answer: one longer on a right one, broken by a wrong one. */
export const runAfter = ({ run, correct }: { run: number; correct: boolean }): number =>
	correct ? run + 1 : 0;

/**
 * The Tempra index over the latest `size` blocks, oldest first, for a trend: `blocks` newest first,
 * and `latest`, when given, the block just played that ends it.
 */
export const indexTrendOf = ({
	blocks,
	latest,
	size
}: {
	blocks: readonly Pick<BlockResult, 'index'>[];
	latest?: Pick<BlockResult, 'index'>;
	size: number;
}): number[] =>
	[...(nonNullish(latest) ? [latest] : []), ...blocks]
		.slice(0, size)
		.map((block) => block.index)
		.reverse();
