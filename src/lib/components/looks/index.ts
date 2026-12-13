import { browser, dev } from '$app/env';
import { BASE_LOOK } from '#lib/components/looks/base/index.js';
import { ESSENZIALE_LOOK } from '#lib/components/looks/essenziale/index.js';
import { DEFAULT_LOOK, LOOK_PREVIEW_PARAM, type LookId } from '#lib/constants/looks.constants.js';
import type { LookViews, PartialLookViews } from '#lib/types/look.js';
import { lookFromParam } from '#lib/utils/look.utils.js';

/**
 * The registry: one entry per look. The default look provides every view
 * (TypeScript checks it); any other provides only the views it redraws.
 */
const LOOK_VIEWS: {
	[Id in LookId]: Id extends typeof DEFAULT_LOOK ? LookViews : PartialLookViews;
} = {
	base: BASE_LOOK,
	essenziale: ESSENZIALE_LOOK
};

// A view a look leaves out is the default look's.
const withFallback = (look: PartialLookViews): LookViews => {
	const fallback = LOOK_VIEWS[DEFAULT_LOOK];

	return {
		screens: { ...fallback.screens, ...look.screens },
		games: { ...fallback.games, ...look.games }
	};
};

// `dev` is false in every build, so the preview never reaches the site or the apps.
const previewLook = (): LookId | undefined =>
	dev && browser
		? lookFromParam(new URLSearchParams(location.search).get(LOOK_PREVIEW_PARAM))
		: undefined;

/** The look on screen: the default, or on the dev server the one `?look=<id>` named at load. */
export const ACTIVE_LOOK: LookId = previewLook() ?? DEFAULT_LOOK;

/** Every view of the active look, the default look's where it has none of its own. */
export const VIEWS: LookViews = withFallback(LOOK_VIEWS[ACTIVE_LOOK]);
