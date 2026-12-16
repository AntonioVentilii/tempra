import Shell from '#lib/components/looks/sprint/Shell.svelte';
import type { ShellViews } from '#lib/types/look.js';

/** Sprint's view of the shell (header, page frame, footer). */
export const SPRINT_SHELL_VIEWS: Partial<ShellViews> = { shell: Shell };
