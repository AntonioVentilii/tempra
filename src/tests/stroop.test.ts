import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { StroopModel } from '#lib/components/games/Stroop.model.svelte.js';
import { STROOP_INKS } from '#lib/constants/stroop.constants.js';
import { fakeClock, fixRandom, gameProps } from './game-harness.ts';

describe('StroopModel', () => {
	it('labels every button with its own colour below level 4', () => {
		const game = new StroopModel(gameProps({ difficulty: 3 }).props);

		assert.deepEqual(
			game.trial.buttons.map((b) => b.ink),
			STROOP_INKS
		);
		assert.ok(game.trial.buttons.every((b) => b.label === b.ink));
	});

	it('from level 4 names every button after another colour', () => {
		const game = new StroopModel(gameProps({ difficulty: 4 }).props);

		assert.equal(game.trial.buttons.length, STROOP_INKS.length);
		assert.ok(game.trial.buttons.every((b) => b.label !== b.ink));
	});

	it('takes the ink as the answer, not the word', () => {
		fakeClock();
		// 0.99: never congruent, so the word and the ink differ.
		fixRandom(0.99);
		const { props, outcomes } = gameProps({ difficulty: 1 });
		const game = new StroopModel(props);
		game.start();
		assert.notEqual(game.trial.word, game.trial.ink);

		game.answer(game.trial.word);
		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);
	});

	it('expires a trial at the level window under time pressure', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps({ difficulty: 1, timePressure: true });
		const game = new StroopModel(props);
		game.start();

		clock.advance(2499);
		assert.deepEqual(outcomes, []);
		clock.advance(1);
		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);
	});

	it('times a right answer from the moment the trial shows', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps({ difficulty: 2 });
		const game = new StroopModel(props);
		game.start();
		clock.advance(640);

		game.answer(game.trial.ink);
		assert.deepEqual(outcomes, [{ correct: true, rt_ms: 640 }]);
	});
});
