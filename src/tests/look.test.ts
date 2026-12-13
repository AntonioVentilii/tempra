import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_LOOK, LOOKS } from '#lib/constants/looks.constants.js';
import { lookFromParam } from '#lib/utils/look.utils.js';

describe('lookFromParam', () => {
	it('names every registered look', () => {
		for (const id of LOOKS) {
			assert.equal(lookFromParam(id), id);
		}
	});

	it('names no look for an unknown or missing value', () => {
		assert.equal(lookFromParam('neon'), undefined);
		assert.equal(lookFromParam(''), undefined);
		assert.equal(lookFromParam(null), undefined);
	});

	it('has a default among the looks', () => {
		assert.ok(LOOKS.includes(DEFAULT_LOOK));
	});
});
