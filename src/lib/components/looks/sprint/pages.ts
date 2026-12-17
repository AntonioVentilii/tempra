import Landing from '#lib/components/looks/sprint/Landing.svelte';
import Privacy from '#lib/components/looks/sprint/Privacy.svelte';
import Terms from '#lib/components/looks/sprint/Terms.svelte';
import type { PageViews } from '#lib/types/look.js';

/** Sprint's views of the pages (landing, privacy, terms). */
export const SPRINT_PAGE_VIEWS: Partial<PageViews> = {
	landing: Landing,
	privacy: Privacy,
	terms: Terms
};
