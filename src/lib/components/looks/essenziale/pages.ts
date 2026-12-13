import Landing from '#lib/components/looks/essenziale/Landing.svelte';
import Privacy from '#lib/components/looks/essenziale/Privacy.svelte';
import Terms from '#lib/components/looks/essenziale/Terms.svelte';
import type { PageViews } from '#lib/types/look.js';

/** Essenziale's views of the pages (landing, privacy, terms); the ones it leaves out are the default look's. */
export const ESSENZIALE_PAGE_VIEWS: Partial<PageViews> = {
	landing: Landing,
	privacy: Privacy,
	terms: Terms
};
