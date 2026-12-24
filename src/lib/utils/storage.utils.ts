import { browser } from '$app/env';
import { STORAGE_PREFIX } from '#lib/constants/storage.constants.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { get, writable } from 'svelte/store';

/** What storage refused to keep, by key, as it would have written it: it lasts for this visit. */
const refused = new Map<string, string>();

/** localStorage can throw (private mode, blocked storage): never let it break the page. */
export const readLocal = <T>(key: string): T | undefined => {
	if (!browser) {
		return;
	}

	try {
		const raw = refused.get(key) ?? localStorage.getItem(STORAGE_PREFIX + key);

		return isNullish(raw) ? undefined : (JSON.parse(raw) as T);
	} catch {
		return;
	}
};

export const writeLocal = (key: string, value: unknown) => {
	if (!browser) {
		return;
	}

	const raw = JSON.stringify(value);

	try {
		localStorage.setItem(STORAGE_PREFIX + key, raw);
		refused.delete(key);
	} catch {
		// Storage unavailable or full: kept in memory, it still works for this visit.
		refused.set(key, raw);
	}
};

/** Erase everything Tempra saved on this device except the listed keys (e.g. the language). */
export const clearLocal = ({ keep = [] }: { keep?: string[] } = {}) => {
	if (!browser) {
		return;
	}

	[...refused.keys()].filter((k) => !keep.includes(k)).forEach((k) => refused.delete(k));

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

	refused.delete(key);

	try {
		localStorage.removeItem(STORAGE_PREFIX + key);
	} catch {
		// Nothing to clean when storage is unavailable.
	}
};

const listOf = <T>(raw: unknown): T[] => (Array.isArray(raw) ? (raw as T[]) : []);

/**
 * A list kept in localStorage that survives reloads and being offline, readable as a Svelte
 * store: the results outbox, the analytics queue, pending erasures. What storage gives back is
 * untrusted, so `parse` checks it (any array by default); `max` keeps only the newest items.
 * Items are removed by identity, so a sender removes exactly what it sent even if more
 * arrived meanwhile.
 */
export const storedList = <T>({
	key,
	parse = listOf,
	max = Number.POSITIVE_INFINITY
}: {
	key: string;
	parse?: (raw: unknown) => T[];
	max?: number;
}) => {
	const list = writable<T[]>(parse(readLocal<unknown>(key)));

	const persist = (next: T[]) => {
		if (next.length === 0) {
			removeLocal(key);
		} else {
			writeLocal(key, next);
		}

		list.set(next);
	};

	return {
		subscribe: list.subscribe,
		items: (): T[] => get(list),
		push: (item: T) => persist([...get(list), item].slice(-max)),
		remove: (sent: readonly T[]) => persist(get(list).filter((item) => !sent.includes(item))),
		clear: () => persist([])
	};
};
