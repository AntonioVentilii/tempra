import { browser, dev } from '$app/env';
import { DEFAULT_LOOK, LOOK_PREVIEW_PARAM, type LookId } from '#lib/constants/looks.constants.js';
import { setAnalyticsContext } from '#lib/services/analytics.service.js';
import { lookFromParam } from '#lib/utils/look.utils.js';
import { readable } from 'svelte/store';

// `dev` is false in every build, so the preview never reaches the site or the apps.
const previewLook = (): LookId | undefined =>
	dev && browser
		? lookFromParam(new URLSearchParams(location.search).get(LOOK_PREVIEW_PARAM))
		: undefined;

/**
 * The look on screen: the default, or on the dev server the one `?look=<id>` named at load.
 * The view registries, `<html data-look>` and every analytics event follow it.
 */
export const lookStore = readable<LookId>(previewLook() ?? DEFAULT_LOOK);

lookStore.subscribe((look) => setAnalyticsContext({ look }));
