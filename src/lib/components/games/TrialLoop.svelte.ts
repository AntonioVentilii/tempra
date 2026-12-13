import type { GameModel } from '#lib/types/game.js';
import type { TrialOutcome } from '#lib/types/result.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { elapsedMs } from '#lib/utils/time.utils.js';

/**
 * How long a trial lasts. A window applies only under time pressure, and the
 * trial waits for an answer otherwise; a show time always moves on (N-back).
 * Either way a view shows the bar only under time pressure.
 */
export type TrialTime = { windowMs: number } | { showMs: number };

export interface TrialLoopOptions<T, A> {
	/** Builds the next trial: once in the constructor, then after every pause. */
	next: () => T;
	/** Whether an answer is right; `null` is the deadline passing. `undefined` reports nothing. */
	judge: (params: { trial: T; answer: A | null }) => boolean | undefined;
	time: TrialTime;
	timePressure: boolean;
	/** Pause after an answer before the next trial shows. */
	gapMs: number;
	onTrial: (outcome: TrialOutcome) => void;
}

const deadlineOf = ({ time, timePressure }: { time: TrialTime; timePressure: boolean }) => {
	if ('showMs' in time) {
		return time.showMs;
	}

	return timePressure ? time.windowMs : undefined;
};

/**
 * The trial cycle the choice games share: show a trial, take the first answer or
 * the deadline, report it, pause, show the next. The deadline lives here, never in
 * what a view draws, so a trial expires whatever the look shows.
 */
export class TrialLoop<T, A> implements GameModel {
	trial: T;
	/** Changes with every trial: views key per-trial pieces (the timer bar) on it. */
	trialId = $state(1);
	/** True while the trial takes an answer: false before `start`, in the pause and after `stop`. */
	open = $state(false);
	/** The time limit a view shows as a bar: only under time pressure, `undefined` otherwise. */
	readonly timerMs: number | undefined;

	readonly #options: TrialLoopOptions<T, A>;
	readonly #deadlineMs: number | undefined;
	#shownAt = 0;
	#deadline: ReturnType<typeof setTimeout> | undefined;
	#gap: ReturnType<typeof setTimeout> | undefined;

	constructor(options: TrialLoopOptions<T, A>) {
		this.#options = options;
		this.#deadlineMs = deadlineOf(options);
		this.timerMs = options.timePressure ? this.#deadlineMs : undefined;
		this.trial = $state.raw(options.next());
	}

	start = (): (() => void) => {
		this.#show();

		return this.stop;
	};

	stop = () => {
		this.open = false;
		clearTimeout(this.#deadline);
		clearTimeout(this.#gap);
	};

	/** The first answer of a trial counts; later ones, and any outside a trial, are ignored. */
	answer = (answer: A | null) => {
		if (!this.open) {
			return;
		}

		this.open = false;
		clearTimeout(this.#deadline);
		const correct = this.#options.judge({ trial: this.trial, answer });

		if (nonNullish(correct)) {
			this.#options.onTrial({
				correct,
				rt_ms: correct && nonNullish(answer) ? elapsedMs(this.#shownAt) : null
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
		this.open = true;
		this.#shownAt = performance.now();

		if (nonNullish(this.#deadlineMs)) {
			this.#deadline = setTimeout(() => this.answer(null), this.#deadlineMs);
		}
	};
}
