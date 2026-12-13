import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FlankerModel } from '#lib/components/games/Flanker.model.svelte.js';
import { fakeClock, fixRandom, gameProps } from './game-harness.ts';

describe('FlankerModel', () => {
	it('puts the target in the middle of a row as long as the level asks', () => {
		const easy = new FlankerModel(gameProps({ difficulty: 1 }).props);
		const hard = new FlankerModel(gameProps({ difficulty: 5 }).props);

		assert.equal(easy.trial.row.length, 3);
		assert.equal(hard.trial.row.length, 7);
		assert.equal(hard.trial.row[3], hard.trial.target);
	});

	it('takes the middle arrow as the answer, not its neighbours', () => {
		fakeClock();
		// 0.9: the target points right; 0.9 < 0.5 is false, so the neighbours agree.
		fixRandom(0.9);
		const { props, outcomes } = gameProps();
		const game = new FlankerModel(props);
		game.start();
		assert.deepEqual(game.trial.row, ['R', 'R', 'R']);

		game.answer('L');
		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);
	});

	it('expires a trial at the level window under time pressure, and shows that window', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps({ difficulty: 1, timePressure: true });
		const game = new FlankerModel(props);
		game.start();
		assert.equal(game.timerMs, 2000);

		clock.advance(2000);
		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);
	});

	it('waits for an answer without time pressure', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps({ difficulty: 1 });
		const game = new FlankerModel(props);
		game.start();
		assert.equal(game.timerMs, undefined);

		clock.advance(10_000);
		game.answer(game.trial.target);
		assert.deepEqual(outcomes, [{ correct: true, rt_ms: 10_000 }]);
	});
});
