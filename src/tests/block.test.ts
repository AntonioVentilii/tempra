import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
import type { SquadConfig } from '#lib/types/config.js';
import { blockLengthS, blockOrder, nextSlotS } from '#lib/utils/block.utils.js';
import { fixRandom } from './game-harness.ts';

const config = (overrides: Partial<SquadConfig> = {}): SquadConfig => ({
	...DEFAULT_SQUAD_CONFIG,
	games: ['stroop', 'nback', 'trail'],
	block_duration_s: 60,
	game_duration_s: 20,
	rounds: 2,
	...overrides
});

describe('blockOrder', () => {
	it('keeps the order the coach set', () => {
		assert.deepEqual(blockOrder(config()), ['stroop', 'nback', 'trail']);
	});

	it('shuffles the games when the order is random', (t) => {
		const random = fixRandom(0);
		t.after(() => random.mock.restore());

		assert.deepEqual(blockOrder(config({ game_order: 'random' })), ['nback', 'trail', 'stroop']);
	});

	it('leaves the coach list untouched', (t) => {
		// A draw that moves every game: a shuffle in place would show.
		const random = fixRandom(0);
		t.after(() => random.mock.restore());
		const games: SquadConfig['games'] = ['stroop', 'nback', 'trail'];

		blockOrder(config({ games, game_order: 'random' }));

		assert.deepEqual(games, ['stroop', 'nback', 'trail']);
	});

	it('plays Stroop when no game is set', () => {
		assert.deepEqual(blockOrder(config({ games: [] })), ['stroop']);
	});
});

describe('blockLengthS', () => {
	it('is the block duration by time', () => {
		assert.equal(blockLengthS(config()), 60);
	});

	it('is every game slot and its pause by rounds', () => {
		assert.equal(blockLengthS(config({ block_mode: 'rounds' })), 3 * 2 * (20 + 1.5));
	});

	it('is in whole seconds', () => {
		assert.equal(blockLengthS(config({ block_mode: 'rounds', rounds: 1 })), 65);
	});
});

describe('nextSlotS', () => {
	it('gives full games by time, then cuts the last one to what is left', () => {
		assert.equal(nextSlotS({ config: config(), played: 0, elapsedS: 0 }), 20);
		assert.equal(nextSlotS({ config: config(), played: 2, elapsedS: 46 }), 14);
	});

	it('never starts a game shorter than the shortest slot', () => {
		assert.equal(nextSlotS({ config: config(), played: 2, elapsedS: 55 }), 8);
	});

	it('ends a block by time in its tail, however few games were played', () => {
		assert.equal(nextSlotS({ config: config(), played: 0, elapsedS: 57 }), undefined);
	});

	it('plays every game its rounds by rounds, whatever the time, then ends', () => {
		const rounds = config({ block_mode: 'rounds' });

		assert.equal(nextSlotS({ config: rounds, played: 5, elapsedS: 500 }), 20);
		assert.equal(nextSlotS({ config: rounds, played: 6, elapsedS: 0 }), undefined);
	});
});
