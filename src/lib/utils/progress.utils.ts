import type { AthleteProgress, BlockResult } from '#lib/types/result.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { verdictOf, type Verdict } from '#lib/utils/scoring.utils.js';

// A look's rewards (level, streak, stars, records, the run of right answers). Level and record
// come from the athlete's progress, which counts every block and never falls; the streak from
// the blocks the device keeps; stars and the run from a block and the game on screen.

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
export const NO_PROGRESS: AthleteProgress = { xp: 0, best: undefined, blocks: 0 };

/** The progress one more block adds: its score in XP, maybe a new best, one block more. */
export const withBlock = (
	progress: AthleteProgress,
	{ score, index }: Pick<BlockResult, 'score' | 'index'>
): AthleteProgress => ({
	xp: progress.xp + score,
	best: Math.max(progress.best ?? index, index),
	blocks: progress.blocks + 1
});

/** The progress a list of blocks adds up to. */
export const progressOf = (
	blocks: readonly Pick<BlockResult, 'score' | 'index'>[]
): AthleteProgress => blocks.reduce(withBlock, NO_PROGRESS);

/** Where a device keeps an athlete's progress: a name within a squad, as the server knows them. */
export const progressKeyOf = ({ code, athlete }: { code: string; athlete: string }): string =>
	`${code}:${athlete}`;

/** The level a total of XP reaches; a look that fills the XP bar step by step reads it at each step. */
export const levelAt = (total: number): Level => ({
	level: 1 + Math.floor(total / XP_PER_LEVEL),
	xp: total % XP_PER_LEVEL
});

/** The day of an instant on the device's calendar, since a streak counts the athlete's days. */
const dayOf = (date: Date): string => date.toDateString();

/**
 * Days in a row with at least one block, up to `now`. A day with no block yet keeps the
 * streak of the day before: it breaks only once a whole day goes by without one.
 */
export const streakDays = ({
	blocks,
	now
}: {
	blocks: readonly BlockResult[];
	now: Date;
}): number => {
	const played = new Set(blocks.map(({ at }) => dayOf(new Date(at))));
	const day = new Date(now);

	if (!played.has(dayOf(day))) {
		day.setDate(day.getDate() - 1);
	}

	let streak = 0;
	while (played.has(dayOf(day))) {
		streak++;
		day.setDate(day.getDate() - 1);
	}

	return streak;
};

/** Stars for a block's accuracy, from 1 to `MAX_STARS`. */
export const starsOf = (accuracy: number): number => STARS[verdictOf(accuracy)];

/** Whether a block beats the best so far; the first block sets the first record. */
export const isNewBest = ({ index, best }: { index: number; best: number | undefined }): boolean =>
	isNullish(best) || index > best;

/** The run of right answers after one more answer: one longer on a right one, broken by a wrong one. */
export const runAfter = ({ run, correct }: { run: number; correct: boolean }): number =>
	correct ? run + 1 : 0;
