import { mountGame } from '#lib/components/games/mountGame.js';
import type { GameModel, GameProps, TrialFeedback } from '#lib/types/game.js';
import { runAfter } from '#lib/utils/progress.utils.js';

/**
 * `mountGame`, plus the last answer the model reports, for a look's right/wrong mark.
 * The outcome reaches the runner unchanged.
 */
export const mountWithFeedback = <M extends GameModel>(
	Model: new (props: GameProps) => M,
	props: () => GameProps
): { game: M; feedback: { last: TrialFeedback | undefined } } => {
	const feedback = $state<{ last: TrialFeedback | undefined }>({ last: undefined });

	const game = mountGame(Model, () => {
		const { onTrial, ...rest } = props();

		return {
			...rest,
			onTrial: (outcome) => {
				feedback.last = {
					id: (feedback.last?.id ?? 0) + 1,
					correct: outcome.correct,
					run: runAfter({ run: feedback.last?.run ?? 0, correct: outcome.correct })
				};
				onTrial(outcome);
			}
		};
	});

	return { game, feedback };
};
