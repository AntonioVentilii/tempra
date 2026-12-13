import { ladder } from '#lib/constants/config.constants.js';
import type { Difficulty } from '#lib/types/config.js';
import type { GameModel, GameProps } from '#lib/types/game.js';
import type { TrialOutcome } from '#lib/types/result.js';
import { randomInt } from '#lib/utils/random.utils.js';
import { elapsedMs } from '#lib/utils/time.utils.js';

export type GoNoGoPhase = 'idle' | 'go' | 'nogo' | 'nogo-deceptive';

/** What a stimulus shows: a colour (its tone) and a word. `undefined` between stimuli. */
export type GoNoGoSignal = 'go' | 'nogo' | undefined;

// A deceptive no-go wears the go colour: only its word tells it apart.
const TONE: Record<GoNoGoPhase, GoNoGoSignal> = {
	idle: undefined,
	go: 'go',
	nogo: 'nogo',
	'nogo-deceptive': 'go'
};
const WORD: Record<GoNoGoPhase, GoNoGoSignal> = {
	idle: undefined,
	go: 'go',
	nogo: 'nogo',
	'nogo-deceptive': 'nogo'
};

const SHOW_MS = [900, 750, 600, 500, 400] as const;
const NOGO_P = [0.2, 0.25, 0.3, 0.35, 0.4] as const;
// From this level half the no-go stimuli wear the go colour.
const DECEPTIVE_FROM: Difficulty = 4;
const DECEPTIVE_P = 0.5;
const IDLE_MIN_MS = 500;
const IDLE_SPREAD_MS = 900;

/** Go/No-Go: tap on go, hold back on no-go. Silence is the answer when the stimulus goes away. */
export class GoNoGoModel implements GameModel {
	phase = $state<GoNoGoPhase>('idle');
	/** The colour to draw: a view maps it to its own go and no-go colours. */
	tone = $derived(TONE[this.phase]);
	/** The word to show. */
	word = $derived(WORD[this.phase]);

	readonly #showMs: number;
	readonly #noGoP: number;
	readonly #deceptive: boolean;
	readonly #onTrial: (outcome: TrialOutcome) => void;
	#running = false;
	#answered = false;
	#shownAt = 0;
	#timer: ReturnType<typeof setTimeout> | undefined;

	constructor({ difficulty, onTrial }: GameProps) {
		this.#showMs = ladder(SHOW_MS, difficulty);
		this.#noGoP = ladder(NOGO_P, difficulty);
		this.#deceptive = difficulty >= DECEPTIVE_FROM;
		this.#onTrial = onTrial;
	}

	start = (): (() => void) => {
		this.#running = true;
		this.#rest();

		return this.stop;
	};

	stop = () => {
		this.#running = false;
		clearTimeout(this.#timer);
	};

	/** Only the first tap of a stimulus counts; taps between stimuli are ignored. */
	tap = () => {
		if (!this.#running || this.phase === 'idle' || this.#answered) {
			return;
		}

		const go = this.phase === 'go';
		this.#answered = true;
		this.#onTrial({ correct: go, rt_ms: go ? elapsedMs(this.#shownAt) : null });
	};

	#rest = () => {
		this.phase = 'idle';
		this.#timer = setTimeout(this.#show, IDLE_MIN_MS + randomInt(IDLE_SPREAD_MS));
	};

	#show = () => {
		this.#answered = false;
		this.#shownAt = performance.now();
		this.phase = Math.random() >= this.#noGoP ? 'go' : this.#nogoPhase();
		this.#timer = setTimeout(this.#close, this.#showMs);
	};

	#nogoPhase = (): GoNoGoPhase =>
		this.#deceptive && Math.random() < DECEPTIVE_P ? 'nogo-deceptive' : 'nogo';

	#close = () => {
		if (!this.#answered) {
			this.#answered = true;
			this.#onTrial({ correct: this.phase !== 'go', rt_ms: null });
		}

		this.#rest();
	};
}
