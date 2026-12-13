import { randomUuid } from '#lib/utils/random.utils.js';
import { readLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';

const KEY = 'device.id';

/** A random id saved under `key`, made the first time it is asked for. */
export const storedRandomId = (key: string): string => {
	const saved = readLocal<string>(key);

	if (nonNullish(saved)) {
		return saved;
	}

	const fresh = randomUuid();
	writeLocal(key, fresh);

	return fresh;
};

/** Stable per-browser id: the presence key, so two tabs of one phone count once. */
export const deviceId = (): string => storedRandomId(KEY);
