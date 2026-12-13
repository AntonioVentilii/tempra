import { browser } from '$app/env';
import { STORAGE_PREFIX } from '#lib/constants/storage.constants.js';
import { isNullish } from '#lib/utils/nullish.utils.js';

/** localStorage can throw (private mode, blocked storage): never let it break the page. */
export const readLocal = <T>(key: string): T | undefined => {
	if (!browser) {
		return;
	}

	try {
		const raw = localStorage.getItem(STORAGE_PREFIX + key);

		return isNullish(raw) ? undefined : (JSON.parse(raw) as T);
	} catch {
		return;
	}
};

export const writeLocal = (key: string, value: unknown) => {
	if (!browser) {
		return;
	}

	try {
		localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
	} catch {
		// Storage unavailable: the in-memory state still works for this visit.
	}
};

/** Erase everything Tempra saved on this device except the listed keys (e.g. the language). */
export const clearLocal = ({ keep = [] }: { keep?: string[] } = {}) => {
	if (!browser) {
		return;
	}

	try {
		Object.keys(localStorage)
			.filter((k) => k.startsWith(STORAGE_PREFIX) && !keep.includes(k.slice(STORAGE_PREFIX.length)))
			.forEach((k) => localStorage.removeItem(k));
	} catch {
		// Nothing to clean when storage is unavailable.
	}
};

export const removeLocal = (key: string) => {
	if (!browser) {
		return;
	}

	try {
		localStorage.removeItem(STORAGE_PREFIX + key);
	} catch {
		// Nothing to clean when storage is unavailable.
	}
};

const listOf = <T>(raw: unknown): T[] => (Array.isArray(raw) ? (raw as T[]) : []);

/**
 * A list kept in localStorage that survives reloads and being offline: the results outbox,
 * the analytics queue, pending erasures. What storage gives back is untrusted, so `parse`
 * checks it (any array by default); `max` keeps only the newest items. Items are removed by
 * identity, so a sender removes exactly what it sent even if more arrived meanwhile.
 */
export const storedList = <T>({
	key,
	parse = listOf,
	max = Number.POSITIVE_INFINITY,
	onChange
}: {
	key: string;
	parse?: (raw: unknown) => T[];
	max?: number;
	onChange?: (items: T[]) => void;
}) => {
	let items = parse(readLocal<unknown>(key));

	const persist = (next: T[]) => {
		items = next;

		if (next.length === 0) {
			removeLocal(key);
		} else {
			writeLocal(key, next);
		}

		onChange?.(next);
	};

	return {
		items: (): T[] => items,
		push: (item: T) => persist([...items, item].slice(-max)),
		remove: (sent: readonly T[]) => persist(items.filter((item) => !sent.includes(item))),
		clear: () => persist([])
	};
};
