import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { BlockResult } from '#lib/types/result.js';
import {
	MAX_STARS,
	NO_PROGRESS,
	XP_PER_LEVEL,
	isNewBest,
	levelAt,
	runAfter,
	starsOf,
	streakDays,
	progressKeyOf,
	progressOf,
	withBlock
} from '#lib/utils/progress.utils.js';

// Local calendar times, so the days are the same in every time zone the tests run in.
const at = (day: number, hour = 10) => new Date(2026, 11, day, hour).toISOString();

const block = ({ score = 100, index = 60, day = 13, hour = 10 } = {}): BlockResult => ({
	at: at(day, hour),
	athlete: 'Sara',
	difficulty: 3,
	score,
	accuracy: 0.8,
	mean_rt_ms: 600,
	index,
	duration_ms: 60_000,
	games: []
});

describe('withBlock', () => {
	it('starts from nothing: no XP, no record, no block', () => {
		assert.deepEqual(NO_PROGRESS, { xp: 0, best: undefined, blocks: 0 });
	});

	it('adds each block its score in XP, keeps the best index and counts it', () => {
		const first = withBlock(NO_PROGRESS, block({ score: 120, index: 61 }));
		assert.deepEqual(first, { xp: 120, best: 61, blocks: 1 });
		assert.deepEqual(withBlock(first, block({ score: 80, index: 74 })), {
			xp: 200,
			best: 74,
			blocks: 2
		});
	});

	it('never falls: a weaker block still adds XP and leaves the record', () => {
		const progress = { xp: 900, best: 80, blocks: 9 };
		assert.deepEqual(withBlock(progress, block({ score: 10, index: 40 })), {
			xp: 910,
			best: 80,
			blocks: 10
		});
	});
});

describe('progressOf / progressKeyOf', () => {
	it('adds up a list of blocks like one block after another', () => {
		assert.deepEqual(progressOf([]), NO_PROGRESS);
		assert.deepEqual(
			progressOf([block({ score: 100, index: 60 }), block({ score: 70, index: 75 })]),
			{
				xp: 170,
				best: 75,
				blocks: 2
			}
		);
	});

	it('keeps the same name in two squads apart', () => {
		assert.notEqual(
			progressKeyOf({ code: 'ABC123', athlete: 'Giulia' }),
			progressKeyOf({ code: 'XYZ789', athlete: 'Giulia' })
		);
	});
});

describe('levelAt', () => {
	it('climbs a level every XP_PER_LEVEL, from level 1', () => {
		assert.deepEqual(levelAt(0), { level: 1, xp: 0 });
		assert.deepEqual(levelAt(450), { level: 1, xp: 450 });
		assert.deepEqual(levelAt(XP_PER_LEVEL), { level: 2, xp: 0 });
		assert.deepEqual(levelAt(2 * XP_PER_LEVEL + 30), { level: 3, xp: 30 });
	});

	it('reads the level at any total, so an XP bar can fill step by step', () => {
		assert.deepEqual(levelAt(XP_PER_LEVEL - 1), { level: 1, xp: XP_PER_LEVEL - 1 });
		assert.deepEqual(levelAt(XP_PER_LEVEL + 10.5), { level: 2, xp: 10.5 });
	});
});

describe('streakDays', () => {
	const now = new Date(2026, 11, 13, 18);

	it('is zero with no blocks', () => {
		assert.equal(streakDays({ blocks: [], now }), 0);
	});

	it('counts days in a row up to today, once per day', () => {
		const blocks = [
			block({ day: 13 }),
			block({ day: 13, hour: 8 }),
			block({ day: 12 }),
			block({ day: 11 })
		];
		assert.equal(streakDays({ blocks, now }), 3);
	});

	it('keeps yesterday’s streak while today has no block yet', () => {
		assert.equal(streakDays({ blocks: [block({ day: 12 }), block({ day: 11 })], now }), 2);
	});

	it('breaks after a whole day without a block', () => {
		assert.equal(streakDays({ blocks: [block({ day: 11 }), block({ day: 10 })], now }), 0);
		assert.equal(streakDays({ blocks: [block({ day: 13 }), block({ day: 11 })], now }), 1);
	});

	it('crosses a month boundary', () => {
		const blocks = [block({ day: 1 }), block({ day: 0 }), block({ day: -1 })];
		assert.equal(streakDays({ blocks, now: new Date(2026, 11, 1, 20) }), 3);
	});
});

describe('starsOf', () => {
	it('gives MAX_STARS to a clean block and one star to a rough one', () => {
		assert.equal(starsOf(1), MAX_STARS);
		assert.equal(starsOf(0.9), 3);
		assert.equal(starsOf(0.75), 2);
		assert.equal(starsOf(0.6), 2);
		assert.equal(starsOf(0.3), 1);
		assert.equal(starsOf(0), 1);
	});
});

describe('isNewBest', () => {
	it('is a record only when the block beats the best so far', () => {
		assert.equal(isNewBest({ index: 75, best: 74 }), true);
		assert.equal(isNewBest({ index: 74, best: 74 }), false);
		assert.equal(isNewBest({ index: 40, best: 74 }), false);
	});

	it('makes the first block the first record', () => {
		assert.equal(isNewBest({ index: 60, best: undefined }), true);
	});
});

describe('runAfter', () => {
	it('grows by one on every right answer', () => {
		assert.equal(runAfter({ run: 0, correct: true }), 1);
		assert.equal(runAfter({ run: 4, correct: true }), 5);
	});

	it('breaks on a wrong answer', () => {
		assert.equal(runAfter({ run: 4, correct: false }), 0);
		assert.equal(runAfter({ run: 0, correct: false }), 0);
	});
});
