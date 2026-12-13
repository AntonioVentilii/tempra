import { mountGame } from '#lib/components/games/mountGame.js';
import type { GameModel, GameProps } from '#lib/types/game.js';

/** The last answer a game reported; `id` tells two answers in a row apart. */
export interface TrialFeedback {
	id: number;
	correct: boolean;
}

/**
 * `mountGame`, plus the last answer the model reports, for the dot and the shake.
 * The outcome reaches the runner unchanged.
 */
export const mountWithFeedback = <M extends GameModel>(
	Model: new (props: GameProps) => M,
	props: () => GameProps
): { game: M; feedback: { last: TrialFeedback | undefined } } => {
	const feedback = $state<{ last: TrialFeedback | undefined }>({ last: undefined });
	let answers = 0;

	const game = mountGame(Model, () => {
		const { onTrial, ...rest } = props();

		return {
			...rest,
			onTrial: (outcome) => {
				answers++;
				feedback.last = { id: answers, correct: outcome.correct };
				onTrial(outcome);
			}
		};
	});

	return { game, feedback };
};
