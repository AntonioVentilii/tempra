import type { Difficulty } from '#lib/types/config.js';
import type { TrialOutcome } from '#lib/types/result.js';

/**
 * Props every game view receives from the block runner. The view creates its
 * game's model with them when it mounts and starts it in `onMount`; the runner
 * unmounts the view when the slot ends, and the cleanup stops the model.
 */
export interface GameProps {
	difficulty: Difficulty;
	timePressure: boolean;
	onTrial: (outcome: TrialOutcome) => void;
}

/** What every game model offers its views: `start` runs the trials and returns the stop. */
export interface GameModel {
	start: () => () => void;
}

/** The last answer a game reported, for a look's right/wrong mark; `id` tells two answers in a row apart. */
export interface TrialFeedback {
	id: number;
	correct: boolean;
	/** Right answers in a row up to this one, in this game: 0 after a wrong one. */
	run: number;
}
