import { DEFAULT_LOOK } from '#lib/constants/looks.constants.js';
import { defaultShareMeta } from '#lib/utils/share.utils.js';
import type { Handle } from '@sveltejs/kit/hooks';

// Runs while prerendering: fills the preview tags of `app.html` from the catalogs, and
// the look, so its tokens apply before the app starts.
export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('%tempra.share%', defaultShareMeta()).replace('%tempra.look%', DEFAULT_LOOK)
	});
