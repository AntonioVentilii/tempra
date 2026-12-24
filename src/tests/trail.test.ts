import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TrailModel } from '#lib/components/games/Trail.model.svelte.js';
import { fakeClock, fixRandom, gameProps } from './game-harness.ts';

const sorted = (values: number[]) => values.toSorted((a, b) => a - b);
const oneTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('TrailModel', () => {
	it('lays out every number of the level once, in a grid of the level width', () => {
		const game = new TrailModel(gameProps({ difficulty: 5 }).props);

		assert.deepEqual(sorted(game.order), oneTo(25));
		assert.equal(game.cols, 5);
		assert.equal(game.next, 1);
	});

	it('times each right tap from the one before and counts a wrong tap as an error', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps();
		const game = new TrailModel(props);
		game.start();
		clock.advance(400);
		game.tap(1);
		clock.advance(250);
		game.tap(3);
		game.tap(2);

		assert.deepEqual(outcomes, [
			{ correct: true, rt_ms: 400 },
			{ correct: false, rt_ms: null },
			{ correct: true, rt_ms: 250 }
		]);
		assert.equal(game.next, 3);
	});

	it('keeps the grid still below level 4', () => {
		fakeClock();
		const game = new TrailModel(gameProps({ difficulty: 3 }).props);
		game.start();
		const before = [...game.order];
		game.tap(1);

		assert.deepEqual(game.order, before);
	});

	it('reshuffles the grid after a right tap from level 4', () => {
		fakeClock();
		fixRandom(0);
		const game = new TrailModel(gameProps({ difficulty: 4 }).props);
		game.start();
		const before = [...game.order];
		game.tap(1);

		assert.notDeepEqual(game.order, before);
		assert.deepEqual(sorted(game.order), oneTo(20));
	});

	it('flashes a finished grid, ignores taps meanwhile, then starts a new one', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps({ difficulty: 1 });
		const game = new TrailModel(props);
		game.start();
		oneTo(9).forEach((n) => game.tap(n));
		assert.equal(game.completed, true);
		game.tap(1);
		assert.equal(outcomes.length, 9);

		clock.advance(700);
		assert.equal(game.completed, false);
		assert.equal(game.next, 1);
		assert.deepEqual(sorted(game.order), oneTo(9));
	});

	it('does not start a new grid after it stops', () => {
		const clock = fakeClock();
		const game = new TrailModel(gameProps({ difficulty: 1 }).props);
		const stop = game.start();
		oneTo(9).forEach((n) => game.tap(n));
		stop();
		clock.advance(700);

		assert.equal(game.completed, true);
	});
});
