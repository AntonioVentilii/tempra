import { TrialLoop } from '#lib/components/games/TrialLoop.svelte.js';
import { ladder } from '#lib/constants/config.constants.js';
import { STROOP_INKS, type StroopInk } from '#lib/constants/stroop.constants.js';
import type { Difficulty } from '#lib/types/config.js';
import type { GameProps } from '#lib/types/game.js';
import { pick, shuffle } from '#lib/utils/random.utils.js';

export interface StroopButton {
	/** The colour the button is painted, and the answer it gives. */
	ink: StroopInk;
	/** The colour its label names. */
	label: StroopInk;
}

export interface StroopTrial {
	word: StroopInk;
	ink: StroopInk;
	buttons: StroopButton[];
}

const WINDOW_MS = [2500, 2000, 1600, 1300, 1000] as const;
const CONGRUENT_P = [0.6, 0.5, 0.4, 0.3, 0.2] as const;
// From this level each button names another colour: extra interference, the answer is still its colour.
const MISNAMED_FROM: Difficulty = 4;
const GAP_MS = 220;

const PLAIN_BUTTONS: StroopButton[] = STROOP_INKS.map((ink) => ({ ink, label: ink }));

// Shifting the labels by one over a shuffle gives every button a name other than its own colour.
const misnamedButtons = (): StroopButton[] => {
	const order = shuffle(STROOP_INKS);

	return order.map((ink, index) => ({ ink, label: order[(index + 1) % order.length] }));
};

/** Stroop: tap the colour of the ink, not the colour the word names. */
export class StroopModel extends TrialLoop<StroopTrial, StroopInk> {
	constructor({ difficulty, timePressure, onTrial }: GameProps) {
		const congruentP = ladder(CONGRUENT_P, difficulty);
		const deadlineMs = timePressure ? ladder(WINDOW_MS, difficulty) : undefined;
		const buttons = difficulty >= MISNAMED_FROM ? misnamedButtons : () => PLAIN_BUTTONS;

		super({
			next: () => {
				const word = pick(STROOP_INKS);
				const ink = Math.random() < congruentP ? word : pick(STROOP_INKS.filter((c) => c !== word));

				return { word, ink, buttons: buttons() };
			},
			judge: ({ trial, answer }) => answer?.key === trial.ink.key,
			deadlineMs,
			timerMs: deadlineMs,
			gapMs: GAP_MS,
			onTrial
		});
	}
}
