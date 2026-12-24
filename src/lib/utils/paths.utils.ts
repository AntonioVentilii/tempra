import {
	CODE_PARAM,
	INVITE_PARAM,
	INVITE_PATH,
	KEY_PARAM
} from '#lib/constants/config.constants.js';

/** The athlete page opened on a squad, its code filled in. */
export const athletePath = (code: string): string => `/athlete?${CODE_PARAM}=${code}`;

/** The coach page opened on a squad with its key: the coach's link. */
export const coachPath = ({ code, key }: { code: string; key: string }): string =>
	`/coach?${CODE_PARAM}=${code}&${KEY_PARAM}=${key}`;

/** The address of a squad's link, from the site's root. */
export const invitePath = (token: string): string =>
	`${INVITE_PATH}?${INVITE_PARAM}=${encodeURIComponent(token)}`;
