import { browser } from '$app/env';
import { STORAGE_PREFIX } from '#lib/constants/storage.constants.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { get, writable } from 'svelte/store';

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

/**
 * A value kept in localStorage, readable as a Svelte store. It follows what another tab of the app
 * writes, or this one's next write would undo it. What storage gives back is untrusted: `parse`
 * turns it into the value, or into the one to start from.
 */
export const storedValue = <T>({ key, parse }: { key: string; parse: (raw: unknown) => T }) => {
	const value = writable<T>(parse(readLocal<unknown>(key)));

	if (browser) {
		window.addEventListener('storage', (event) => {
			if (event.key === STORAGE_PREFIX + key) {
				value.set(parse(readLocal<unknown>(key)));
			}
		});
	}

	return {
		subscribe: value.subscribe,
		set: (next: T) => {
			writeLocal(key, next);
			value.set(next);
		}
	};
};

const listOf = <T>(raw: unknown): T[] => (Array.isArray(raw) ? (raw as T[]) : []);

/**
 * A list kept in localStorage that survives reloads and being offline, readable as a Svelte
 * store: the results outbox, the analytics queue, pending erasures. What storage gives back is
 * untrusted, so `parse` checks it (any array by default); `max` keeps only the newest items.
 * Items are removed by what they hold, not by identity (another tab's write replaces them all), so
 * a sender removes exactly what it sent even if more arrived meanwhile.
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
	const list = storedValue<T[]>({ key, parse });

	const persist = (next: T[]) => {
		list.set(next);

		if (next.length === 0) {
			removeLocal(key);
		}
	};

	return {
		subscribe: list.subscribe,
		items: (): T[] => get(list),
		push: (item: T) => persist([...get(list), item].slice(-max)),
		remove: (sent: readonly T[]) => {
			const gone = new Set(sent.map((item) => JSON.stringify(item)));
			persist(get(list).filter((item) => !gone.has(JSON.stringify(item))));
		},
		clear: () => persist([])
	};
};
