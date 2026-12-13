import { TrialLoop } from '#lib/components/games/TrialLoop.svelte.js';
import { ladder } from '#lib/constants/config.constants.js';
import type { GameProps } from '#lib/types/game.js';

export type FlankerDir = 'L' | 'R';

export interface FlankerTrial {
	target: FlankerDir;
	/** Every arrow of the row, the target in the middle. */
	row: FlankerDir[];
}

const WINDOW_MS = [2000, 1600, 1300, 1000, 800] as const;
const INCONGRUENT_P = [0.5, 0.6, 0.7, 0.8, 0.8] as const;
const ARROWS = [3, 5, 5, 7, 7] as const;
const GAP_MS = 200;

const opposite = (dir: FlankerDir): FlankerDir => (dir === 'L' ? 'R' : 'L');

/** Flanker: tap the direction of the middle arrow, whatever its neighbours point to. */
export class FlankerModel extends TrialLoop<FlankerTrial, FlankerDir> {
	constructor({ difficulty, timePressure, onTrial }: GameProps) {
		const windowMs = ladder(WINDOW_MS, difficulty);
		const incongruentP = ladder(INCONGRUENT_P, difficulty);
		const count = ladder(ARROWS, difficulty);
		const deadlineMs = timePressure ? windowMs : undefined;

		super({
			next: () => {
				const target: FlankerDir = Math.random() < 0.5 ? 'L' : 'R';
				const flank = Math.random() < incongruentP ? opposite(target) : target;
				const mid = Math.floor(count / 2);

				return {
					target,
					row: Array.from({ length: count }, (_, i) => (i === mid ? target : flank))
				};
			},
			judge: ({ trial, answer }) => answer === trial.target,
			deadlineMs,
			timerMs: deadlineMs,
			gapMs: GAP_MS,
			onTrial
		});
	}
}
