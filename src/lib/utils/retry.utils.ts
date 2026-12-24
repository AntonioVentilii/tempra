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
	let report = onFailure;

	const attempt = async () => {
		try {
			await read();
		} catch {
			if (stopped) {
				return;
			}

			report?.();
			report = undefined;
			timer = setTimeout(() => void attempt(), RETRY_MS);
		}
	};

	void attempt();

	return () => {
		stopped = true;
		clearTimeout(timer);
	};
};
