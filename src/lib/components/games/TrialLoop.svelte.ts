import type { GameModel } from '#lib/types/game.js';
import type { TrialOutcome } from '#lib/types/result.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';

export interface TrialLoopOptions<T, A> {
	/** Builds the next trial: once in the constructor, then after every pause. */
	next: () => T;
	/** Whether an answer is right; `null` is the deadline passing. `undefined` reports nothing. */
	judge: (params: { trial: T; answer: A | null }) => boolean | undefined;
	/** A trial expires this long after it shows; `undefined` waits for an answer. */
	deadlineMs: number | undefined;
	/** The time limit a view shows as a bar: only under time pressure, `undefined` otherwise. */
	timerMs: number | undefined;
	/** Pause after an answer before the next trial shows. */
	gapMs: number;
	onTrial: (outcome: TrialOutcome) => void;
}

/**
 * The trial cycle the choice games share: show a trial, take the first answer or
 * the deadline, report it, pause, show the next. The deadline lives here, never in
 * what a view draws, so a trial expires whatever the look shows.
 */
export class TrialLoop<T, A> implements GameModel {
	trial: T;
	/** Changes with every trial: views key per-trial pieces (the timer bar) on it. */
	trialId = $state(1);
	/** True while the trial takes an answer, false during the pause after it. */
	open = $state(false);
	readonly timerMs: number | undefined;

	readonly #options: TrialLoopOptions<T, A>;
	#running = false;
	#shownAt = 0;
	#deadline: ReturnType<typeof setTimeout> | undefined;
	#gap: ReturnType<typeof setTimeout> | undefined;

	constructor(options: TrialLoopOptions<T, A>) {
		this.#options = options;
		this.timerMs = options.timerMs;
		this.trial = $state.raw(options.next());
	}

	start = (): (() => void) => {
		this.#running = true;
		this.#show();

		return this.stop;
	};

	stop = () => {
		this.#running = false;
		clearTimeout(this.#deadline);
		clearTimeout(this.#gap);
	};

	/** The first answer of a trial counts; later ones, and any after `stop`, are ignored. */
	answer = (answer: A | null) => {
		if (!this.#running || !this.open) {
			return;
		}

		this.open = false;
		clearTimeout(this.#deadline);
		const correct = this.#options.judge({ trial: this.trial, answer });

		if (nonNullish(correct)) {
			this.#options.onTrial({
				correct,
				rt_ms: correct && nonNullish(answer) ? Math.round(performance.now() - this.#shownAt) : null
			});
		}

		this.#gap = setTimeout(this.#advance, this.#options.gapMs);
	};

	#advance = () => {
		this.trial = this.#options.next();
		this.trialId++;
		this.#show();
	};

	#show = () => {
		const { deadlineMs } = this.#options;
		this.open = true;
		this.#shownAt = performance.now();

		if (nonNullish(deadlineMs)) {
			this.#deadline = setTimeout(() => this.answer(null), deadlineMs);
		}
	};
}
