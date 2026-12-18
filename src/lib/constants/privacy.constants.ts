import type { I18nKey } from '#lib/constants/messages/it.js';

export interface PrivacySection {
	title: I18nKey;
	text?: I18nKey;
	items?: I18nKey[];
}

/** The sections of /privacy in order, for every look. The lead says it all; each section stays folded until someone asks. */
export const PRIVACY_SECTIONS: readonly PrivacySection[] = [
	{
		title: 'privacy.data.title',
		items: [
			'privacy.data.1',
			'privacy.data.2',
			'privacy.data.3',
			'privacy.data.4',
			'privacy.data.5',
			'privacy.data.6'
		]
	},
	{
		title: 'privacy.account.title',
		items: [
			'privacy.account.1',
			'privacy.account.2',
			'privacy.account.3',
			'privacy.account.4',
			'privacy.account.5',
			'privacy.account.6',
			'privacy.account.7',
			'privacy.account.8'
		]
	},
	{ title: 'privacy.see.title', text: 'privacy.see.text' },
	{ title: 'privacy.minors.title', text: 'privacy.minors.text' },
	{ title: 'privacy.rights.title', text: 'privacy.rights.text' },
	{
		title: 'privacy.where.title',
		items: ['privacy.where.1', 'privacy.where.2', 'privacy.where.3']
	},
	{ title: 'privacy.keep.title', text: 'privacy.keep.text' },
	{
		title: 'privacy.analytics.title',
		items: [
			'privacy.analytics.1',
			'privacy.analytics.2',
			'privacy.analytics.3',
			'privacy.analytics.4',
			'privacy.analytics.5'
		]
	},
	{ title: 'privacy.why.title', text: 'privacy.why.text' },
	{ title: 'privacy.who.title', text: 'privacy.who.text' }
];
