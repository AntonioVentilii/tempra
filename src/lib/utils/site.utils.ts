import { dev } from '$app/env';
import { SITE_ORIGIN } from '#lib/constants/site.constants.js';

/**
 * Where the links people share point: the public site. The page's own origin will not do, since
 * inside the apps it is `localhost`; only the dev server links to itself.
 */
export const siteUrl = (path: string): string => `${dev ? location.origin : SITE_ORIGIN}${path}`;
