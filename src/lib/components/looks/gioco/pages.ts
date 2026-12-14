import Landing from '#lib/components/looks/gioco/Landing.svelte';
import type { PageViews } from '#lib/types/look.js';

/** Gioco's views of the pages (landing, privacy, terms); Essenziale draws the ones not here. */
export const GIOCO_PAGE_VIEWS: Partial<PageViews> = { landing: Landing };
