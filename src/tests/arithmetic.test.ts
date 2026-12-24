import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	ArithmeticModel,
	type ArithmeticTrial
} from '#lib/components/games/Arithmetic.model.svelte.js';
import { fakeClock, gameProps } from './game-harness.ts';

// Reads the prompt back with its typographic operators.
const solve = (prompt: string) => {
	const [a, op, b] = prompt.split(' ');
	const [x, y] = [Number(a), Number(b)];

	return op === '+' ? x + y : op === '−' ? x - y : x * y;
};

// Plays `count` trials, answering each right, and returns every trial seen.
const play = ({ difficulty, count }: { difficulty: 1 | 3 | 5; count: number }) => {
	const clock = fakeClock();
	const game = new ArithmeticModel(gameProps({ difficulty }).props);
	game.start();
	const trials: ArithmeticTrial[] = [];

	for (let i = 0; i < count; i++) {
		trials.push(game.trial);
		game.answer(game.trial.result);
		clock.advance(200);
	}

	return trials;
};

describe('ArithmeticModel', () => {
	it('offers the result and three distinct non-negative wrong answers', () => {
		for (const trial of play({ difficulty: 5, count: 200 })) {
			assert.equal(solve(trial.prompt), trial.result);
			assert.equal(trial.choices.length, 4);
			assert.equal(new Set(trial.choices).size, 4);
			assert.ok(trial.choices.includes(trial.result));
			assert.ok(trial.choices.every((c) => c >= 0));
		}
	});

	it('never multiplies below level 3', () => {
		assert.ok(play({ difficulty: 1, count: 200 }).every((t) => !t.prompt.includes('×')));
	});

	it('multiplies from level 3', () => {
		assert.ok(play({ difficulty: 3, count: 200 }).some((t) => t.prompt.includes('×')));
	});

	it('counts the result as right and anything else as wrong', () => {
		fakeClock();
		const { props, outcomes } = gameProps();
		const game = new ArithmeticModel(props);
		game.start();

		game.answer(game.trial.result + 1);
		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);

		const { props: again, outcomes: right } = gameProps();
		const fresh = new ArithmeticModel(again);
		fresh.start();
		fresh.answer(fresh.trial.result);
		assert.deepEqual(right, [{ correct: true, rt_ms: 0 }]);
	});

	it('expires a trial at the level window under time pressure', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps({ difficulty: 5, timePressure: true });
		const game = new ArithmeticModel(props);
		game.start();
		assert.equal(game.timerMs, 3000);

		clock.advance(3000);
		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);
	});
});
