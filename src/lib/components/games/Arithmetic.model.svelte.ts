import { TrialLoop } from '#lib/components/games/TrialLoop.svelte.js';
import { ladder } from '#lib/constants/config.constants.js';
import type { Difficulty } from '#lib/types/config.js';
import type { GameProps } from '#lib/types/game.js';
import { pick, randomInt, shuffle } from '#lib/utils/random.utils.js';

export interface ArithmeticTrial {
	/** The problem as shown, with typographic operators (`7 × 8`, `12 − 5`). */
	prompt: string;
	result: number;
	/** The result and three wrong answers, shuffled. */
	choices: number[];
}

const RANGE = [10, 20, 50, 100, 200] as const;
const WINDOW_MS = [7000, 6000, 5000, 4000, 3000] as const;
const TIMES_FROM: Difficulty = 3;
// Close distractors only from this level; below, half of them are far off.
const CLOSE_ONLY_FROM: Difficulty = 4;
const OFFSETS = [-10, -3, -2, -1, 1, 2, 3, 10];
const WRONG_CHOICES = 3;
const GAP_MS = 200;

const makeProblem = ({ range, times }: { range: number; times: boolean }) => {
	const op = pick(times ? ['+', '-', '×'] : ['+', '-']);
	let a = 1 + randomInt(range);
	let b = 1 + randomInt(range);

	if (op === '×') {
		const max = Math.min(12, Math.max(3, Math.floor(range / 8)));
		a = 2 + randomInt(max);
		b = 2 + randomInt(max);

		return { prompt: `${a} × ${b}`, result: a * b };
	}

	if (op === '-') {
		if (b > a) {
			[a, b] = [b, a];
		}

		return { prompt: `${a} − ${b}`, result: a - b };
	}

	return { prompt: `${a} + ${b}`, result: a + b };
};

const wrongAnswers = ({ result, closeOnly }: { result: number; closeOnly: boolean }) => {
	const wrongs: number[] = [];

	while (wrongs.length < WRONG_CHOICES) {
		const w = result + pick(OFFSETS) * (closeOnly ? 1 : pick([1, 1, 2]));

		if (w !== result && w >= 0 && !wrongs.includes(w)) {
			wrongs.push(w);
		}
	}

	return wrongs;
};

/** Arithmetic: tap the result of a sum, a difference or a product among four. */
export class ArithmeticModel extends TrialLoop<ArithmeticTrial, number> {
	constructor({ difficulty, timePressure, onTrial }: GameProps) {
		const range = ladder(RANGE, difficulty);
		const times = difficulty >= TIMES_FROM;
		const closeOnly = difficulty >= CLOSE_ONLY_FROM;
		const deadlineMs = timePressure ? ladder(WINDOW_MS, difficulty) : undefined;

		super({
			next: () => {
				const { prompt, result } = makeProblem({ range, times });

				return {
					prompt,
					result,
					choices: shuffle([result, ...wrongAnswers({ result, closeOnly })])
				};
			},
			judge: ({ trial, answer }) => answer === trial.result,
			deadlineMs,
			timerMs: deadlineMs,
			gapMs: GAP_MS,
			onTrial
		});
	}
}
