const RETRY_MS = 5000;

/**
 * Reads what a screen has nothing to show without, again after a failure until it works: with a weak
 * signal nothing else would ask. `onFailure` hears of the first failure only. Answers how to stop.
 */
export const untilRead = ({
	read,
	onFailure
}: {
	read: () => Promise<void>;
	onFailure?: () => void;
}): (() => void) => {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let stopped = false;

	const attempt = async (first: boolean) => {
		try {
			await read();
		} catch {
			if (stopped) {
				return;
			}

			if (first) {
				onFailure?.();
			}

			timer = setTimeout(() => void attempt(false), RETRY_MS);
		}
	};

	void attempt(true);

	return () => {
		stopped = true;
		clearTimeout(timer);
	};
};
