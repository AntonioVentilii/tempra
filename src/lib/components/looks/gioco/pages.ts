import Landing from '#lib/components/looks/gioco/Landing.svelte';
import Privacy from '#lib/components/looks/gioco/Privacy.svelte';
import Terms from '#lib/components/looks/gioco/Terms.svelte';
import type { PageViews } from '#lib/types/look.js';

/** Gioco's views of the pages (landing, privacy, terms). */
export const GIOCO_PAGE_VIEWS: Partial<PageViews> = {
	landing: Landing,
	privacy: Privacy,
	terms: Terms
};
