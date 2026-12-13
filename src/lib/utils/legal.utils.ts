import { ANALYTICS_RETENTION_MONTHS } from '#lib/constants/analytics.constants.js';
import { LEGAL_EMAIL, LEGAL_OWNER } from '#lib/constants/legal.constants.js';
import type { Locale } from '#lib/constants/locale.constants.js';
import { t } from '#lib/utils/i18n.utils.js';
import { isNullish } from '#lib/utils/nullish.utils.js';

interface LegalContact {
	owner?: string;
	email?: string;
}

/** A draft until both are set: one alone still leaves a placeholder on the page. */
export const isLegalDraft = ({
	owner = LEGAL_OWNER,
	email = LEGAL_EMAIL
}: LegalContact = {}): boolean => isNullish(owner) || isNullish(email);

/** `{owner}` and `{contact}` for the legal copy, or the placeholder while they are unset. */
export const legalValues = ({
	locale,
	owner = LEGAL_OWNER,
	email = LEGAL_EMAIL
}: LegalContact & { locale: Locale }): { owner: string; contact: string } => ({
	owner: owner ?? t({ locale, key: 'legal.owner.pending' }),
	contact: email ?? t({ locale, key: 'legal.contact.pending' })
});

/** Every placeholder of the privacy copy: the legal contact and how long statistics are kept. */
export const privacyValues = ({ locale }: { locale: Locale }) => ({
	...legalValues({ locale }),
	months: ANALYTICS_RETENTION_MONTHS
});
