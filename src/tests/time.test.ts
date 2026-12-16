import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { localDayOf } from '#lib/utils/time.utils.js';

describe('localDayOf', () => {
	it('writes the day on the device calendar, as the server stores it', () => {
		assert.equal(localDayOf(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
		assert.equal(localDayOf(new Date(2026, 11, 31, 0, 1)), '2026-12-31');
	});
});
