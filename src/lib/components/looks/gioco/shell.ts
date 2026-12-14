import Shell from '#lib/components/looks/gioco/Shell.svelte';
import type { ShellViews } from '#lib/types/look.js';

/** Gioco's view of the shell (header, page frame, footer). */
export const GIOCO_SHELL_VIEWS: Partial<ShellViews> = { shell: Shell };
