import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TrialLoop } from '#lib/components/games/TrialLoop.svelte.js';
import { fakeClock, gameProps } from './game-harness.ts';

// Trials are the numbers 1, 2, 3...; the right answer repeats the trial.
const loop = ({ deadlineMs }: { deadlineMs?: number } = {}) => {
	const { props, outcomes } = gameProps();
	let n = 0;
	const game = new TrialLoop<number, number>({
		next: () => ++n,
		judge: ({ trial, answer }) => answer === trial,
		deadlineMs,
		timerMs: deadlineMs,
		gapMs: 200,
		onTrial: props.onTrial
	});

	return { game, outcomes };
};

describe('TrialLoop', () => {
	it('shows the first trial before it starts and takes answers once started', () => {
		const clock = fakeClock();
		const { game, outcomes } = loop();
		assert.equal(game.trial, 1);
		game.answer(1);
		assert.deepEqual(outcomes, []);

		game.start();
		clock.advance(350);
		game.answer(1);
		assert.deepEqual(outcomes, [{ correct: true, rt_ms: 350 }]);
	});

	it('counts the first answer of a trial and ignores the rest until the next one', () => {
		const clock = fakeClock();
		const { game, outcomes } = loop();
		game.start();
		game.answer(7);
		game.answer(1);
		assert.equal(game.open, false);
		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);

		clock.advance(200);
		assert.equal(game.trial, 2);
		assert.equal(game.trialId, 2);
		assert.equal(game.open, true);
	});

	it('expires a trial at its deadline, whatever a view draws', () => {
		const clock = fakeClock();
		const { game, outcomes } = loop({ deadlineMs: 1000 });
		game.start();
		clock.advance(999);
		assert.deepEqual(outcomes, []);
		clock.advance(1);
		assert.deepEqual(outcomes, [{ correct: false, rt_ms: null }]);

		// The next trial gets its own deadline after the pause.
		clock.advance(200);
		clock.advance(1000);
		assert.equal(outcomes.length, 2);
	});

	it('waits for an answer when there is no deadline', () => {
		const clock = fakeClock();
		const { game, outcomes } = loop();
		game.start();
		clock.advance(60_000);
		assert.deepEqual(outcomes, []);
		assert.equal(game.trial, 1);
	});

	it('reports nothing for a trial the judge leaves out', () => {
		const clock = fakeClock();
		const { props, outcomes } = gameProps();
		const game = new TrialLoop<number, number>({
			next: () => 1,
			judge: () => undefined,
			deadlineMs: 500,
			timerMs: undefined,
			gapMs: 100,
			onTrial: props.onTrial
		});
		game.start();
		clock.advance(500);
		assert.deepEqual(outcomes, []);
		assert.equal(game.open, false);
	});

	it('stops: no answer, no deadline and no next trial after the cleanup', () => {
		const clock = fakeClock();
		const { game, outcomes } = loop({ deadlineMs: 1000 });
		const stop = game.start();
		game.answer(1);
		stop();
		clock.advance(5000);
		game.answer(2);
		assert.equal(game.trial, 1);
		assert.equal(outcomes.length, 1);
	});
});
