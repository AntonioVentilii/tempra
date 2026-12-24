import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { blockKpis, formatPercent, formatRt, initialsOf } from '#lib/utils/format.utils.js';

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

describe('initialsOf', () => {
	it('takes the first letter of up to two words, in capitals', () => {
		assert.equal(initialsOf('giulia'), 'G');
		assert.equal(initialsOf('  Velocisti  under 20 '), 'VU');
		assert.equal(initialsOf('Anna Maria Rossi'), 'AM');
		assert.equal(initialsOf(''), '');
		assert.equal(initialsOf('🦊 Marco'), '🦊M');
	});
});

describe('blockKpis', () => {
	it('reads accuracy, mean reaction time and points, in that order', () => {
		assert.deepEqual(blockKpis({ accuracy: 0.9, mean_rt_ms: 540, score: 80 }), [
			{ key: 'summary.accuracy', value: '90%' },
			{ key: 'summary.rt', value: '540 ms' },
			{ key: 'summary.score', value: 80 }
		]);
	});
});
