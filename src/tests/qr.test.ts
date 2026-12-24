import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { qrPath } from '#lib/utils/qr.utils.js';

describe('qrPath', () => {
	it('draws a square code with its finders inside four modules of quiet zone', () => {
		const { size, path } = qrPath('https://tempra.training/join?invite=ab12');
		const modules = size - 8;
		assert.ok(modules >= 21 && (modules - 17) % 4 === 0, String(size));
		// The top-left finder's corner module is dark, right past the quiet zone.
		assert.ok(path.startsWith('M4 4h1v1h-1z'));
	});
});
