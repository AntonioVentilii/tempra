import Shell from '#lib/components/looks/essenziale/Shell.svelte';
import type { ShellViews } from '#lib/types/look.js';

/** Essenziale's views of the shell (header, footer); the ones it leaves out are the default look's. */
export const ESSENZIALE_SHELL_VIEWS: Partial<ShellViews> = { shell: Shell };
