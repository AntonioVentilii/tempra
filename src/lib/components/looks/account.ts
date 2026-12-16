import { ESSENZIALE_ACCOUNT_VIEWS } from '#lib/components/looks/essenziale/account.js';
import { GIOCO_ACCOUNT_VIEWS } from '#lib/components/looks/gioco/account.js';
import { SPOGLIATOIO_ACCOUNT_VIEWS } from '#lib/components/looks/spogliatoio/account.js';
import { SPRINT_ACCOUNT_VIEWS } from '#lib/components/looks/sprint/account.js';
import { viewsOf } from '#lib/components/looks/index.js';
import type { AccountViews } from '#lib/types/look.js';

/** The registry of the account views: one line per look that draws them. */
export const ACCOUNT_VIEWS = viewsOf<AccountViews>({
	essenziale: ESSENZIALE_ACCOUNT_VIEWS,
	gioco: GIOCO_ACCOUNT_VIEWS,
	spogliatoio: SPOGLIATOIO_ACCOUNT_VIEWS,
	sprint: SPRINT_ACCOUNT_VIEWS
});
