import { afterEach, mock } from 'node:test';
import type { Difficulty } from '#lib/types/config.js';
import type { GameProps } from '#lib/types/game.js';
import type { TrialOutcome } from '#lib/types/result.js';

// Shared by the game model specs: a fake clock that drives both the timers and
// `performance.now`, a fixed `Math.random`, and the outcomes a model reports.

afterEach(() => {
	mock.timers.reset();
	mock.restoreAll();
});

/** Timers and `performance.now` move only when the spec says so. */
export const fakeClock = () => {
	let now = 0;
	mock.timers.enable({ apis: ['setTimeout'] });
	mock.method(performance, 'now', () => now);

	return {
		advance: (ms: number) => {
			now += ms;
			mock.timers.tick(ms);
		}
	};
};

/** Every `Math.random()` returns `value` from now on. */
export const fixRandom = (value: number) => mock.method(Math, 'random', () => value);

export const gameProps = ({
	difficulty = 1,
	timePressure = false
}: { difficulty?: Difficulty; timePressure?: boolean } = {}): {
	props: GameProps;
	outcomes: TrialOutcome[];
} => {
	const outcomes: TrialOutcome[] = [];

	return {
		props: { difficulty, timePressure, onTrial: (outcome) => outcomes.push(outcome) },
		outcomes
	};
};
