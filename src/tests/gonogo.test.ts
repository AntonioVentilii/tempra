import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GoNoGoModel } from '#lib/components/games/GoNoGo.model.svelte.js';
import { fakeClock, fixRandom, gameProps } from './game-harness.ts';

// With Math.random fixed at 0 the pause before a stimulus is its shortest.
const IDLE_MS = 500;
// Level 1 shows a stimulus for 900 ms.
const SHOW_MS = 900;

describe('GoNoGoModel', () => {
	it('rests, then shows a stimulus that a tap answers once', () => {
		const clock = fakeClock();
		// 0.99: a go stimulus (0.99 is not under the no-go share).
		fixRandom(0.99);
		const { props, outcomes } = gameProps();
		const game = new GoNoGoModel(props);
		game.start();
		game.tap();
		assert.equal(game.phase, 'idle');

		clock.advance(IDLE_MS + 891);
		assert.equal(game.phase, 'go');
		assert.equal(game.tone, 'go');
		assert.equal(game.word, 'go');
		clock.advance(280);
		game.tap();
		game.tap();
		assert.deepEqual(outcomes, [{ correct: true, rt_ms: 280 }]);
	});

	it('counts a go let pass as an error', () => {
		const clock = fakeClock();
		fixRandom(0.99);
		const { props, outcomes } = gameProps();
		const game = new GoNoGoModel(props);
		game.start();
		clock.advance(IDLE_MS + 891);
		clock.advance(SHOW_MS);

		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);
		assert.equal(game.phase, 'idle');
	});

	it('counts a no-go held back as right and a tapped one as wrong', () => {
		const clock = fakeClock();
		// 0: a no-go stimulus after the shortest pause.
		fixRandom(0);
		const { props, outcomes } = gameProps();
		const game = new GoNoGoModel(props);
		game.start();
		clock.advance(IDLE_MS);
		assert.equal(game.phase, 'nogo');
		clock.advance(SHOW_MS);
		clock.advance(IDLE_MS);
		game.tap();

		assert.deepEqual(outcomes, [
			{ correct: true, rt_ms: null },
			{ correct: false, rt_ms: null }
		]);
	});

	it('from level 4 dresses no-go stimuli in the go colour, with the no-go word', () => {
		const clock = fakeClock();
		fixRandom(0);
		const game = new GoNoGoModel(gameProps({ difficulty: 4 }).props);
		game.start();
		clock.advance(IDLE_MS);

		assert.equal(game.phase, 'nogo-deceptive');
		assert.equal(game.tone, 'go');
		assert.equal(game.word, 'nogo');
	});

	it('stops showing stimuli once stopped', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps();
		const game = new GoNoGoModel(props);
		const stop = game.start();
		stop();
		clock.advance(10_000);

		assert.equal(game.phase, 'idle');
		assert.deepEqual(outcomes, []);
	});
});
