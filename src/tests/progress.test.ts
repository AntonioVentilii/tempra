import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { BlockResult } from '#lib/types/result.js';
import {
	MAX_STARS,
	XP_PER_LEVEL,
	isPersonalBest,
	levelAt,
	levelOf,
	personalBest,
	runAfter,
	starsOf,
	streakDays,
	xpOf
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

describe('levelOf', () => {
	it('starts at level 1 with no XP', () => {
		assert.deepEqual(levelOf([]), { level: 1, xp: 0 });
	});

	it('adds up the scores and climbs a level every XP_PER_LEVEL', () => {
		assert.deepEqual(levelOf([block({ score: 200 }), block({ score: 250 })]), {
			level: 1,
			xp: 450
		});
		assert.deepEqual(levelOf([block({ score: XP_PER_LEVEL })]), { level: 2, xp: 0 });
		assert.deepEqual(levelOf([block({ score: 2 * XP_PER_LEVEL + 30 })]), { level: 3, xp: 30 });
	});
});

describe('xpOf and levelAt', () => {
	it('earn each block its score', () => {
		assert.equal(xpOf([]), 0);
		assert.equal(xpOf([block({ score: 120 }), block({ score: 80 })]), 200);
	});

	it('read the level at any total, so an XP bar can fill step by step', () => {
		assert.deepEqual(levelAt(0), { level: 1, xp: 0 });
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

describe('personalBest / isPersonalBest', () => {
	const earlier = [block({ index: 61 }), block({ index: 74 }), block({ index: 58 })];

	it('is the highest index, none before the first block', () => {
		assert.equal(personalBest(earlier), 74);
		assert.equal(personalBest([]), undefined);
	});

	it('is a record only when the block beats every earlier one', () => {
		assert.equal(isPersonalBest({ result: block({ index: 75 }), earlier }), true);
		assert.equal(isPersonalBest({ result: block({ index: 74 }), earlier }), false);
		assert.equal(isPersonalBest({ result: block({ index: 40 }), earlier }), false);
	});

	it('makes the first block the first record', () => {
		assert.equal(isPersonalBest({ result: block(), earlier: [] }), true);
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
