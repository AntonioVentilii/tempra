import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatPercent, formatRt, initialsOf } from '#lib/utils/format.utils.js';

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
	});
});
