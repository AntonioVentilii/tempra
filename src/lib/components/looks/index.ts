import { DEFAULT_LOOK, type LookId } from '#lib/constants/looks.constants.js';
import { lookStore } from '#lib/stores/look.store.js';
import { fromStore } from 'svelte/store';

const activeLook = fromStore(lookStore);

/** One entry per look for a group of views: the default look provides them all, the others what they redraw. */
export type LookEntries<Views> = {
	[Id in LookId]: Id extends typeof DEFAULT_LOOK ? Views : Partial<Views>;
};

/**
 * The views of a group for the look on screen, the default look's where it has none of its own.
 * Each view is read when it is used, so a component reading one in `$derived` or in its markup
 * follows a change of look.
 */
export const viewsOf = <Views extends object>(entries: LookEntries<Views>): Views =>
	new Proxy(entries[DEFAULT_LOOK], {
		get: (fallback, key) =>
			entries[activeLook.current][key as keyof Views] ?? fallback[key as keyof Views]
	});
