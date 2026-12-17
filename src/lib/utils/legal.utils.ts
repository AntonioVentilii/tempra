import { ANALYTICS_RETENTION_MONTHS } from '#lib/constants/analytics.constants.js';
import {
	ACCOUNTS_LEGAL,
	LEGAL_EMAIL,
	LEGAL_OWNER,
	REPORT_SECTION,
	TERMS_SECTIONS
} from '#lib/constants/legal.constants.js';
import type { Locale } from '#lib/constants/locale.constants.js';
import { PRIVACY_SECTIONS } from '#lib/constants/privacy.constants.js';
import { t } from '#lib/utils/i18n.utils.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import type { Snippet } from 'svelte';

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

/**
 * Whether a person born in `birthYear` needs a guardian's agreement in `year`. With only the year
 * of birth known, someone who may still be under the age counts as under it. No age is set until
 * the lawyer decides (`ACCOUNTS_LEGAL.guardianUnderAge`), so today nobody does.
 */
export const needsGuardian = ({
	birthYear,
	year,
	underAge = ACCOUNTS_LEGAL.guardianUnderAge
}: {
	birthYear: number;
	year: number;
	underAge?: number;
}): boolean => nonNullish(underAge) && year - birthYear <= underAge;

/** One folded section of a legal page, its copy resolved. */
export interface LegalSection {
	title: string;
	/** The anchor a link lands on. */
	id?: string;
	open: boolean;
	text?: string;
	items?: string[];
}

/** A legal page's copy in the reader's language, the same for every look: only how it is drawn changes. */
export interface LegalPageCopy {
	title: string;
	lead: string;
	updated: string;
	/** The note that operator and contact are not set yet; absent once they are. */
	draft?: string;
	sections: LegalSection[];
}

// The privacy copy also says how long statistics are kept.
const privacySections = (locale: Locale): LegalSection[] => {
	const values = { ...legalValues({ locale }), months: ANALYTICS_RETENTION_MONTHS };

	return PRIVACY_SECTIONS.map(({ title, text, items }) => ({
		title: t({ locale, key: title }),
		open: false,
		text: isNullish(text) ? undefined : t({ locale, key: text, values }),
		items: items?.map((key) => t({ locale, key, values }))
	}));
};

// The section the footer's report link lands on stays open: a closed one would hide the answer.
const termsSections = (locale: Locale): LegalSection[] => {
	const values = legalValues({ locale });

	return TERMS_SECTIONS.map((id) => ({
		id,
		title: t({ locale, key: `terms.${id}.title` }),
		open: id === REPORT_SECTION,
		text: t({ locale, key: `terms.${id}.text`, values })
	}));
};

const SECTIONS = { privacy: privacySections, terms: termsSections };

/** The legal pages; each names its copy (`<page>.title`, `.lead`, `.updated`) and its `data-tid`. */
export type LegalPageId = keyof typeof SECTIONS;

/** The props of a look's legal page, which its privacy and terms draw: the page, and an action after the sections. */
export interface LegalPageProps {
	page: LegalPageId;
	children?: Snippet;
}

export const legalPage = ({
	page,
	locale
}: {
	page: LegalPageId;
	locale: Locale;
}): LegalPageCopy => ({
	title: t({ locale, key: `${page}.title` }),
	lead: t({ locale, key: `${page}.lead` }),
	updated: t({ locale, key: `${page}.updated` }),
	draft: isLegalDraft() ? t({ locale, key: 'legal.draft' }) : undefined,
	sections: SECTIONS[page](locale)
});
