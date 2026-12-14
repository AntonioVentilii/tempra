// Who runs Tempra and how to reach them: the only two values /privacy and /terms
// need from outside the catalogs. While either is unset both pages say they are a
// draft and show the placeholder. Fill both before a store submission (HANDOVER.md).
import { SITE_ORIGIN } from '#lib/constants/site.constants.js';

export const LEGAL_OWNER: string | undefined = undefined;
// A forwarder on the site's domain (Namecheap → Redirect Email), read by the owner.
export const LEGAL_EMAIL: string | undefined = `privacy@${new URL(SITE_ORIGIN).host}`;

export const TERMS_SECTIONS = [
	'service',
	'use',
	'content',
	'report',
	'health',
	'availability',
	'liability',
	'code',
	'law'
] as const;

/** The terms section the footer's report link lands on. */
export const REPORT_SECTION: (typeof TERMS_SECTIONS)[number] = 'report';
