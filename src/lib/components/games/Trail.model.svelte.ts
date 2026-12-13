import { ladder } from '#lib/constants/config.constants.js';
import type { Difficulty } from '#lib/types/config.js';
import type { GameModel, GameProps } from '#lib/types/game.js';
import type { TrialOutcome } from '#lib/types/result.js';
import { shuffle } from '#lib/utils/random.utils.js';
import { elapsedMs } from '#lib/utils/time.utils.js';

const TOTAL = [9, 12, 16, 20, 25] as const;
const COLS = [3, 4, 4, 5, 5] as const;
// From this level the grid reshuffles after every correct tap: no spatial memory to lean on.
const MOVING_FROM: Difficulty = 4;
const DONE_FLASH_MS = 700;

/**
 * Trail: tap the numbers in order. Each tap is a trial; the reaction time of a
 * correct tap runs from the previous correct one. A finished grid flashes, then
 * starts again shuffled.
 */
export class TrailModel implements GameModel {
	/** The numbers in grid order. */
	order: number[];
	/** The number to tap now; every number below it is done. */
	next = $state(1);
	/** True while a finished grid flashes before the next one. */
	completed = $state(false);
	readonly total: number;
	readonly cols: number;

	readonly #moving: boolean;
	readonly #onTrial: (outcome: TrialOutcome) => void;
	#lastTap = 0;
	#flash: ReturnType<typeof setTimeout> | undefined;

	constructor({ difficulty, onTrial }: GameProps) {
		this.total = ladder(TOTAL, difficulty);
		this.cols = ladder(COLS, difficulty);
		this.#moving = difficulty >= MOVING_FROM;
		this.#onTrial = onTrial;
		this.order = $state(this.#fresh());
	}

	start = (): (() => void) => {
		this.#lastTap = performance.now();

		return this.stop;
	};

	stop = () => clearTimeout(this.#flash);

	tap = (value: number) => {
		if (this.completed) {
			return;
		}

		if (value !== this.next) {
			this.#onTrial({ correct: false, rt_ms: null });

			return;
		}

		this.#onTrial({ correct: true, rt_ms: elapsedMs(this.#lastTap) });
		this.#lastTap = performance.now();
		this.next++;

		if (this.next > this.total) {
			this.completed = true;
			this.#flash = setTimeout(this.#restart, DONE_FLASH_MS);

			return;
		}

		if (this.#moving) {
			this.order = shuffle(this.order);
		}
	};

	#fresh = () => shuffle(Array.from({ length: this.total }, (_, i) => i + 1));

	#restart = () => {
		this.order = this.#fresh();
		this.next = 1;
		this.completed = false;
		this.#lastTap = performance.now();
	};
}
