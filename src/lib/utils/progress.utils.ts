import type { BlockResult } from '#lib/types/result.js';
import { verdictOf, type Verdict } from '#lib/utils/scoring.utils.js';

// A look's rewards (level, streak, stars, records, the run of right answers), derived from the
// blocks the device already keeps and the answers of the game on screen: never stored, never
// sent. The functions on blocks take one athlete's blocks.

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

/** All the XP the blocks earned: each block its score. */
export const xpOf = (blocks: readonly Pick<BlockResult, 'score'>[]): number =>
	blocks.reduce((sum, { score }) => sum + score, 0);

/** The level a total of XP reaches; a look that fills the XP bar step by step reads it at each step. */
export const levelAt = (total: number): Level => ({
	level: 1 + Math.floor(total / XP_PER_LEVEL),
	xp: total % XP_PER_LEVEL
});

/** The level the blocks add up to. */
export const levelOf = (blocks: readonly BlockResult[]): Level => levelAt(xpOf(blocks));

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

/** The best Tempra index among the blocks; `undefined` before the first. */
export const personalBest = (blocks: readonly BlockResult[]): number | undefined =>
	blocks.length > 0 ? Math.max(...blocks.map(({ index }) => index)) : undefined;

/** Whether a block beats every earlier one; the first block sets the first record. */
export const isPersonalBest = ({
	result,
	earlier
}: {
	result: BlockResult;
	earlier: readonly BlockResult[];
}): boolean => earlier.every(({ index }) => result.index > index);

/** The run of right answers after one more answer: one longer on a right one, broken by a wrong one. */
export const runAfter = ({ run, correct }: { run: number; correct: boolean }): number =>
	correct ? run + 1 : 0;
