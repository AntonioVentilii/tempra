import LookOffer from '#lib/components/looks/essenziale/LookOffer.svelte';
import Shell from '#lib/components/looks/essenziale/Shell.svelte';
import type { ShellViews } from '#lib/types/look.js';

/** Essenziale's views of the shell (header, footer, the look offer). */
export const ESSENZIALE_SHELL_VIEWS: ShellViews = { shell: Shell, lookOffer: LookOffer };
