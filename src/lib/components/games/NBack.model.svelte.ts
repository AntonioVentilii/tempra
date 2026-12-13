import { TrialLoop } from '#lib/components/games/TrialLoop.svelte.js';
import { ladder, NBACK_N } from '#lib/constants/config.constants.js';
import type { GameProps } from '#lib/types/game.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { pick } from '#lib/utils/random.utils.js';

export interface NBackTrial {
	letter: string;
	/** Whether the letter repeats the one n steps back. */
	isMatch: boolean;
	/** False for the first n letters, which have nothing to compare with. */
	comparable: boolean;
}

const SHOW_MS = [2000, 1700, 1500, 1200, 1000] as const;
const LETTERS = 'BCDFGHKLMNPRSTVZ'.split('');
const MATCH_P = 0.33;
const GAP_MS = 250;

const judge = ({ trial, answer }: { trial: NBackTrial; answer: boolean | null }) => {
	if (nonNullish(answer)) {
		return answer === trial.isMatch;
	}

	// Letting a letter pass says "different"; the first n letters have nothing to compare with.
	return trial.comparable ? !trial.isMatch : undefined;
};

/**
 * N-back: say whether the letter matches the one n steps back. Each letter shows
 * for a fixed time whatever the time pressure: letting it pass is the answer
 * "different", so a silent match is an error and a silent non-match is right.
 */
export class NBackModel extends TrialLoop<NBackTrial, boolean> {
	readonly n: number;

	constructor({ difficulty, timePressure, onTrial }: GameProps) {
		const n = ladder(NBACK_N, difficulty);
		const showMs = ladder(SHOW_MS, difficulty);
		const seq: string[] = [];

		super({
			next: () => {
				const comparable = seq.length >= n;
				// Nothing to compare with while not comparable: the filter then keeps every letter.
				const back = seq[seq.length - n];
				const isMatch = comparable && Math.random() < MATCH_P;
				const letter = isMatch ? back : pick(LETTERS.filter((l) => l !== back));
				seq.push(letter);

				return { letter, isMatch, comparable };
			},
			judge,
			deadlineMs: showMs,
			timerMs: timePressure ? showMs : undefined,
			gapMs: GAP_MS,
			onTrial
		});
		this.n = n;
	}
}
