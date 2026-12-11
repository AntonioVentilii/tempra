import { defaultShareMeta } from '#lib/utils/share.utils.js';
import type { Handle } from '@sveltejs/kit/hooks';

// Runs while prerendering: fills the preview tags of `app.html` from the catalogs.
export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%tempra.share%', defaultShareMeta())
	});
