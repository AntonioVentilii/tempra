import LookOffer from '#lib/components/looks/spogliatoio/LookOffer.svelte';
import Shell from '#lib/components/looks/spogliatoio/Shell.svelte';
import type { ShellViews } from '#lib/types/look.js';

/** Spogliatoio's frame (header, page, footer) and its "Ti piace così?" as a chat. */
export const SPOGLIATOIO_SHELL_VIEWS: Partial<ShellViews> = { shell: Shell, lookOffer: LookOffer };
