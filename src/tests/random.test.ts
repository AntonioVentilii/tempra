import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import { createNonce, randomUuid } from '#lib/utils/random.utils.js';

describe('createNonce', () => {
	it('hashes the raw nonce with SHA-256, in hex, as Supabase checks it', async () => {
		const { raw, hashed } = await createNonce();

		assert.equal(hashed, createHash('sha256').update(raw).digest('hex'));
	});

	it('is 32 random bytes in hex, new every time', async () => {
		const [first, second] = await Promise.all([createNonce(), createNonce()]);

		assert.match(first.raw, /^[0-9a-f]{64}$/);
		assert.notEqual(first.raw, second.raw);
	});
});

describe('randomUuid', () => {
	it('is a version 4 UUID', () => {
		assert.match(
			randomUuid(),
			/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
		);
	});
});
