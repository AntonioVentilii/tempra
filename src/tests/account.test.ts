import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isValidHandle, normaliseHandle } from '#lib/utils/account.utils.js';

describe('normaliseHandle / isValidHandle', () => {
	it('stores a handle trimmed and in lower case', () => {
		assert.equal(normaliseHandle('  Giulia_R '), 'giulia_r');
	});

	it('takes 3 to 20 lowercase letters, digits, dots or underscores', () => {
		for (const handle of ['abc', 'giulia.r', 'g_99', 'a'.repeat(20)]) {
			assert.equal(isValidHandle(handle), true, handle);
		}
	});

	it('refuses a handle too short, too long, with spaces, capitals or other signs', () => {
		for (const handle of ['ab', 'a'.repeat(21), 'giu lia', 'Giulia', 'giulia!', 'gìulia', '']) {
			assert.equal(isValidHandle(handle), false, handle);
		}
	});
});
