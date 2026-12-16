import { INVITE_PARAM, INVITE_PATH } from '#lib/constants/config.constants.js';

/** The athlete page opened on a squad, its code filled in. */
export const athletePath = (code: string): string => `/athlete?code=${code}`;

/** The address of a squad's link, from the site's root. */
export const invitePath = (token: string): string =>
	`${INVITE_PATH}?${INVITE_PARAM}=${encodeURIComponent(token)}`;
