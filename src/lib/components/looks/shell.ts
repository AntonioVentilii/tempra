import { ESSENZIALE_SHELL_VIEWS } from '#lib/components/looks/essenziale/shell.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { ShellViews } from '#lib/types/look.js';

/** The registry of the shell views: one line per look that draws them. */
export const SHELL_VIEWS = viewsOf<ShellViews>({
	essenziale: ESSENZIALE_SHELL_VIEWS
});
