import { DEFAULT_LOOK } from '#lib/constants/looks.constants.js';
import type { LookId } from '#lib/types/look.js';
import { lookStore } from '#lib/stores/look.store.js';
import { followingViews } from '#lib/utils/look.utils.js';
import { fromStore } from 'svelte/store';

const activeLook = fromStore(lookStore);

/** One entry per look for a group of views: the default look provides them all, the others what they redraw. */
export type LookEntries<Views> = {
	[Id in LookId]: Id extends typeof DEFAULT_LOOK ? Views : Partial<Views>;
};

/** The views of a group for the look on screen, the default look's where it has none of its own. */
export const viewsOf = <Views extends object>(entries: LookEntries<Views>): Views =>
	followingViews({
		entries,
		fallback: entries[DEFAULT_LOOK],
		current: () => activeLook.current
	});
