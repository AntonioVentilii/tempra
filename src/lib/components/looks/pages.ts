import { ESSENZIALE_PAGE_VIEWS } from '#lib/components/looks/essenziale/pages.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { PageViews } from '#lib/types/look.js';

/** The registry of the pages views: one line per look that draws them. */
export const PAGE_VIEWS = viewsOf<PageViews>({
	essenziale: ESSENZIALE_PAGE_VIEWS
});
