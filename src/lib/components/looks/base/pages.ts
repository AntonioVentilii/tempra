import Landing from '#lib/components/looks/base/Landing.svelte';
import Privacy from '#lib/components/looks/base/Privacy.svelte';
import Terms from '#lib/components/looks/base/Terms.svelte';
import type { PageViews } from '#lib/types/look.js';

export const BASE_PAGE_VIEWS: PageViews = { landing: Landing, privacy: Privacy, terms: Terms };
