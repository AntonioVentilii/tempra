import Landing from '#lib/components/looks/spogliatoio/Landing.svelte';
import Privacy from '#lib/components/looks/spogliatoio/Privacy.svelte';
import Terms from '#lib/components/looks/spogliatoio/Terms.svelte';
import type { PageViews } from '#lib/types/look.js';

/** Spogliatoio's pages (landing, privacy, terms), told by Tempra in the room. */
export const SPOGLIATOIO_PAGE_VIEWS: Partial<PageViews> = {
	landing: Landing,
	privacy: Privacy,
	terms: Terms
};
