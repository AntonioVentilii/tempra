import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { NBackModel } from '#lib/components/games/NBack.model.svelte.js';
import { fakeClock, fixRandom, gameProps } from './game-harness.ts';

// Level 1: one back, each letter for 2 s, 250 ms between letters.
const SHOW_MS = 2000;
const GAP_MS = 250;

describe('NBackModel', () => {
	it('compares with the letter n steps back, n from the level ladder', () => {
		const clock = fakeClock();
		// Level 5: three back, so the first three letters have nothing to compare with.
		const game = new NBackModel(gameProps({ difficulty: 5 }).props);
		game.start();
		const comparable: boolean[] = [];

		for (let i = 0; i < 4; i++) {
			comparable.push(game.trial.comparable);
			clock.advance(1000);
			clock.advance(GAP_MS);
		}

		assert.deepEqual(comparable, [false, false, false, true]);
	});

	it('matches the letter three back at level 5, not the last one', () => {
		const clock = fakeClock();
		// Three different letters, then a draw low enough for a match.
		const draws = [0, 0.3, 0.6, 0];
		mock.method(Math, 'random', () => draws.shift() ?? 0);
		const game = new NBackModel(gameProps({ difficulty: 5 }).props);
		game.start();
		const letters: string[] = [];

		for (let i = 0; i < 3; i++) {
			letters.push(game.trial.letter);
			clock.advance(1000);
			clock.advance(GAP_MS);
		}

		assert.equal(new Set(letters).size, 3);
		assert.equal(game.trial.isMatch, true);
		assert.equal(game.trial.letter, letters[0]);
	});

	it('lets the first letters pass without a verdict', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps({ difficulty: 1 });
		const game = new NBackModel(props);
		game.start();
		assert.equal(game.trial.comparable, false);

		clock.advance(SHOW_MS);
		assert.deepEqual(outcomes, []);
	});

	it('moves on after each letter even without time pressure', () => {
		const clock = fakeClock();
		const game = new NBackModel(gameProps({ difficulty: 1 }).props);
		game.start();
		assert.equal(game.timerMs, undefined);

		clock.advance(SHOW_MS);
		assert.equal(game.open, false);
		clock.advance(GAP_MS);
		assert.equal(game.trialId, 2);
		assert.equal(game.open, true);
	});

	it('counts a silent match as an error and a confirmed one as right', () => {
		const clock = fakeClock();
		// 0: always the first letter, and always a match once there is one to make.
		fixRandom(0);
		const { props, outcomes } = gameProps({ difficulty: 1 });
		const game = new NBackModel(props);
		game.start();
		clock.advance(SHOW_MS);
		clock.advance(GAP_MS);
		assert.equal(game.trial.isMatch, true);

		clock.advance(SHOW_MS);
		clock.advance(GAP_MS);
		clock.advance(300);
		game.answer(true);
		assert.deepEqual(outcomes, [
			{ correct: false, rt_ms: null },
			{ correct: true, rt_ms: 300 }
		]);
	});

	it('counts a silent non-match as right, with no reaction time', () => {
		const clock = fakeClock();
		// 0.99: never a match, and always a letter other than the one before.
		fixRandom(0.99);
		const { props, outcomes } = gameProps({ difficulty: 1, timePressure: true });
		const game = new NBackModel(props);
		game.start();
		assert.equal(game.timerMs, SHOW_MS);
		clock.advance(SHOW_MS);
		clock.advance(GAP_MS);
		assert.equal(game.trial.isMatch, false);

		clock.advance(SHOW_MS);
		assert.deepEqual(outcomes, [{ correct: true, rt_ms: null }]);
	});
});
