import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blockKpisOf, formatPercent, formatRt } from '#lib/utils/format.utils.js';

describe('formatPercent', () => {
	it('rounds a share to a whole percent', () => {
		assert.equal(formatPercent(0.873), '87%');
		assert.equal(formatPercent(0), '0%');
		assert.equal(formatPercent(1), '100%');
	});
});

describe('formatRt', () => {
	it('reads milliseconds, or a dash when there is no time', () => {
		assert.equal(formatRt(412), '412 ms');
		assert.equal(formatRt(null), '–');
	});
});

describe('blockKpisOf', () => {
	it('lists accuracy, reaction time and points, written as every summary shows them', () => {
		assert.deepEqual(blockKpisOf({ accuracy: 0.853, mean_rt_ms: null, score: 140 }), [
			{ key: 'summary.accuracy', value: '85%' },
			{ key: 'summary.rt', value: '–' },
			{ key: 'summary.score', value: 140 }
		]);
	});
});
