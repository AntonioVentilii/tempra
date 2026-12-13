import { browser, dev } from '$app/env';
import { DEFAULT_LOOK, LOOK_PREVIEW_PARAM, type LookId } from '#lib/constants/looks.constants.js';
import { lookFromParam } from '#lib/utils/look.utils.js';

// `dev` is false in every build, so the preview never reaches the site or the apps.
const previewLook = (): LookId | undefined =>
	dev && browser
		? lookFromParam(new URLSearchParams(location.search).get(LOOK_PREVIEW_PARAM))
		: undefined;

/** The look on screen: the default, or on the dev server the one `?look=<id>` named at load. */
export const ACTIVE_LOOK: LookId = previewLook() ?? DEFAULT_LOOK;

/** One entry per look for a group of views: the default look provides them all, the others what they redraw. */
export type LookEntries<Views> = {
	[Id in LookId]: Id extends typeof DEFAULT_LOOK ? Views : Partial<Views>;
};

/** The active look's views of a group, the default look's where it has none of its own. */
export const viewsOf = <Views extends object>(entries: LookEntries<Views>): Views => ({
	...entries[DEFAULT_LOOK],
	...entries[ACTIVE_LOOK]
});
