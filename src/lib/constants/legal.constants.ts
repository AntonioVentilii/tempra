// Who runs Tempra and how to reach them: the two values /privacy and /terms need
// besides the catalogs and the limits set in the code. While either is unset both
// pages say they are a draft and show the placeholder. Fill both before a store
// submission (HANDOVER.md).
import { SITE_ORIGIN } from '#lib/constants/site.constants.js';

export const LEGAL_OWNER: string | undefined = undefined;
// A forwarder on the site's domain (Namecheap → Redirect Email); docs/ai/pr-and-ci.md says who reads it.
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

/** What accounts wait for from the lawyer, in one place: Antonio switches them after the OK. */
interface AccountsLegal {
	/** `/account` in the menu, once the privacy copy for accounts is approved. Until then it opens only by its address. */
	inMenu: boolean;
	/**
	 * Below which age a guardian must agree to an account. Pending (decision 7 of the account plan):
	 * while it is unset nobody is asked, and the year of birth is not asked either.
	 */
	guardianUnderAge: number | undefined;
}

export const ACCOUNTS_LEGAL: AccountsLegal = { inMenu: false, guardianUnderAge: undefined };
