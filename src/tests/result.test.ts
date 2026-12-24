import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { RemoteResult } from '#lib/types/result.js';
import { resultTextsOf } from '#lib/utils/result.utils.js';

const row: RemoteResult = {
	id: 'r1',
	code: 'TESTSQ',
	athlete: 'Giulia',
	game: 'block',
	difficulty: 4,
	score: 140,
	accuracy: 0.853,
	mean_rt_ms: null,
	trials: 26,
	duration_ms: 90_000,
	params: {},
	created_at: '2026-12-16T07:04:00.000Z',
	user_id: null
};

describe('resultTextsOf', () => {
	it('writes each part of a block once, a dash where a value is missing', () => {
		const texts = resultTextsOf({ row, locale: 'it' });
		assert.equal(texts.accuracy, '85%');
		assert.equal(texts.rt, '–');
		assert.equal(texts.index, '–');
		assert.equal(texts.difficulty, 4);
		assert.equal(texts.score, 140);
	});

	it('reads the index the block carries', () => {
		assert.equal(resultTextsOf({ row: { ...row, params: { index: 82 } }, locale: 'it' }).index, 82);
	});
});
