import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { untilRead } from '#lib/utils/retry.utils.js';

const settle = () => new Promise((resolve) => setImmediate(resolve));

describe('untilRead', () => {
	it('reads again after each failure until it works, and tells of the first only', async () => {
		mock.timers.enable({ apis: ['setTimeout'] });
		let reads = 0;
		let told = 0;
		untilRead({
			read: () => (++reads < 3 ? Promise.reject(new Error('offline')) : Promise.resolve()),
			onFailure: () => told++
		});
		await settle();
		assert.deepEqual([reads, told], [1, 1]);

		for (const expected of [2, 3, 3]) {
			mock.timers.tick(5000);
			await settle();
			assert.equal(reads, expected);
		}

		assert.equal(told, 1);
		mock.timers.reset();
	});

	it('neither tells nor tries again once stopped', async () => {
		mock.timers.enable({ apis: ['setTimeout'] });
		let reads = 0;
		let told = 0;
		const stop = untilRead({
			read: () => {
				reads++;

				return Promise.reject(new Error('offline'));
			},
			onFailure: () => told++
		});
		stop();
		await settle();
		mock.timers.tick(20_000);
		await settle();
		assert.deepEqual([reads, told], [1, 0]);
		mock.timers.reset();
	});
});
