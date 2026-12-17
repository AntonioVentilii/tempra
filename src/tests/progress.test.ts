import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { BlockResult } from '#lib/types/result.js';
import {
	deviceProgressOf,
	indexTrendOf,
	isNewBest,
	levelAt,
	MAX_STARS,
	NO_PROGRESS,
	progressKeyOf,
	progressOf,
	runAfter,
	starsOf,
	streakOf,
	withBlock,
	XP_PER_LEVEL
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
	it('starts from nothing: no XP, no record, no block, no day', () => {
		assert.deepEqual(NO_PROGRESS, {
			xp: 0,
			best: undefined,
			blocks: 0,
			day: undefined,
			streak: 0
		});
	});

	it('adds each block its score in XP, keeps the best index and counts it', () => {
		const first = withBlock(NO_PROGRESS, block({ score: 120, index: 61 }));
		assert.deepEqual(first, { xp: 120, best: 61, blocks: 1, day: '2026-12-13', streak: 1 });
		assert.deepEqual(withBlock(first, block({ score: 80, index: 74 })), {
			xp: 200,
			best: 74,
			blocks: 2,
			day: '2026-12-13',
			streak: 1
		});
	});

	it('never falls: a weaker block still adds XP and leaves the record', () => {
		const progress = { xp: 900, best: 80, blocks: 9, day: '2026-12-13', streak: 4 };
		assert.deepEqual(withBlock(progress, block({ score: 10, index: 40 })), {
			xp: 910,
			best: 80,
			blocks: 10,
			day: '2026-12-13',
			streak: 4
		});
	});

	it('lengthens the streak on the next day and starts it again after a gap', () => {
		const progress = { ...NO_PROGRESS, day: '2026-12-13', streak: 4 };
		assert.equal(withBlock(progress, block({ day: 14 })).streak, 5);
		assert.equal(withBlock(progress, block({ day: 16 })).streak, 1);
		assert.equal(withBlock(progress, block({ day: 16 })).day, '2026-12-16');
	});

	it('leaves the streak and the day for a block sent late', () => {
		const progress = { ...NO_PROGRESS, day: '2026-12-13', streak: 4 };
		const late = withBlock(progress, block({ day: 11 }));
		assert.equal(late.streak, 4);
		assert.equal(late.day, '2026-12-13');
	});

	it('crosses a month boundary', () => {
		const progress = { ...NO_PROGRESS, day: '2026-11-30', streak: 2 };
		assert.equal(withBlock(progress, block({ day: 1 })).streak, 3);
	});
});

describe('progressOf / progressKeyOf / deviceProgressOf', () => {
	it('adds up a list of blocks, oldest first, like one block after another', () => {
		assert.deepEqual(progressOf([]), NO_PROGRESS);
		assert.deepEqual(
			progressOf([
				block({ score: 100, index: 60, day: 11 }),
				block({ score: 70, index: 75, day: 12 })
			]),
			{ xp: 170, best: 75, blocks: 2, day: '2026-12-12', streak: 2 }
		);
	});

	it('keeps the same name in two squads apart', () => {
		assert.notEqual(
			progressKeyOf({ code: 'ABC123', athlete: 'Giulia' }),
			progressKeyOf({ code: 'XYZ789', athlete: 'Giulia' })
		);
	});

	const newestFirst = [block({ score: 70, day: 12 }), block({ score: 100, day: 11 })];

	it('reads what the device stored, over its blocks', () => {
		const stored = { xp: 5000, best: 90, blocks: 80, day: '2026-12-12', streak: 9 };
		assert.deepEqual(deviceProgressOf({ stored, blocks: newestFirst }), stored);
	});

	it('adds up the blocks when nothing is stored yet', () => {
		assert.deepEqual(
			deviceProgressOf({ stored: undefined, blocks: newestFirst }),
			progressOf(newestFirst.toReversed())
		);
	});

	it('fills in the streak of what was stored before it was kept', () => {
		assert.deepEqual(
			deviceProgressOf({ stored: { xp: 5000, best: 90, blocks: 80 }, blocks: newestFirst }),
			{ xp: 5000, best: 90, blocks: 80, day: '2026-12-12', streak: 2 }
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

describe('streakOf', () => {
	const now = new Date(2026, 11, 13, 18);
	const playedOn = (day: string) => ({ ...NO_PROGRESS, day, streak: 3 });

	it('is zero before the first block', () => {
		assert.equal(streakOf({ progress: NO_PROGRESS, now }), 0);
	});

	it('counts the days in a row up to today', () => {
		assert.equal(streakOf({ progress: playedOn('2026-12-13'), now }), 3);
	});

	it('keeps yesterday’s streak while today has no block yet', () => {
		assert.equal(streakOf({ progress: playedOn('2026-12-12'), now }), 3);
	});

	it('breaks after a whole day without a block', () => {
		assert.equal(streakOf({ progress: playedOn('2026-12-11'), now }), 0);
	});

	it('crosses a month boundary', () => {
		assert.equal(streakOf({ progress: playedOn('2026-11-30'), now: new Date(2026, 11, 1, 8) }), 3);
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

describe('indexTrendOf', () => {
	const blocks = [{ index: 70 }, { index: 66 }, { index: 61 }];

	it('reads the latest blocks oldest first', () => {
		assert.deepEqual(indexTrendOf({ blocks, size: 2 }), [66, 70]);
	});

	it('ends with the block just played, within the size', () => {
		assert.deepEqual(indexTrendOf({ blocks, latest: { index: 74 }, size: 3 }), [66, 70, 74]);
	});
});
