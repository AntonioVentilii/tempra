import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ACCOUNTS_LEGAL, LEGAL_EMAIL, TERMS_SECTIONS } from '#lib/constants/legal.constants.js';
import { SUPPORTED_LOCALES } from '#lib/constants/locale.constants.js';
import { PRIVACY_SECTIONS } from '#lib/constants/privacy.constants.js';
import { t } from '#lib/utils/i18n.utils.js';
import { isLegalDraft, legalPage, legalValues, needsGuardian } from '#lib/utils/legal.utils.js';

const owner = 'Tempra Srl';
const email = 'ciao@example.com';

describe('legal values', () => {
	it('stays a draft until the owner is set, the email being on the site domain', () => {
		assert.equal(LEGAL_EMAIL, 'privacy@tempra.training');
		assert.equal(isLegalDraft(), true);
		assert.equal(isLegalDraft({ email }), true);
		assert.equal(isLegalDraft({ owner }), false);
		assert.equal(isLegalDraft({ owner, email }), false);
	});

	it('shows the owner placeholder in the reader language while unset', () => {
		assert.deepEqual(legalValues({ locale: 'it' }), {
			owner: '[DA COMPLETARE: nome]',
			contact: 'privacy@tempra.training'
		});
		assert.equal(legalValues({ locale: 'pt-BR' }).owner, '[A COMPLETAR: nome]');
	});

	it('uses the values it is given', () => {
		assert.deepEqual(legalValues({ locale: 'en', owner }), {
			owner,
			contact: 'privacy@tempra.training'
		});
		assert.deepEqual(legalValues({ locale: 'en', owner, email }), { owner, contact: email });
	});
});

describe('legal page copy', () => {
	it('lists every section in order, with no raw key or placeholder, in every language', () => {
		for (const locale of SUPPORTED_LOCALES) {
			const privacy = legalPage({ page: 'privacy', locale });
			const terms = legalPage({ page: 'terms', locale });
			assert.equal(privacy.sections.length, PRIVACY_SECTIONS.length);
			assert.deepEqual(
				terms.sections.map(({ id }) => id),
				[...TERMS_SECTIONS]
			);

			const text = JSON.stringify([privacy, terms]);
			assert.doesNotMatch(text, /\{\w+\}/);
			assert.doesNotMatch(text, /"(privacy|terms)\.[\w.]+"/);
		}
	});

	it('opens only the reports section, where the footer link lands', () => {
		const open = legalPage({ page: 'terms', locale: 'it' }).sections.filter((s) => s.open);
		assert.deepEqual(
			open.map(({ id }) => id),
			['report']
		);
		assert.ok(open[0].text?.includes('privacy@tempra.training'));
		assert.equal(
			legalPage({ page: 'privacy', locale: 'it' }).sections.some((s) => s.open),
			false
		);
	});

	it('carries the draft note while the owner is unset', () => {
		assert.equal(
			legalPage({ page: 'terms', locale: 'en' }).draft,
			t({ locale: 'en', key: 'legal.draft' })
		);
	});
});

describe('accounts waiting on the lawyer', () => {
	it('keeps the account out of the menu and asks no guardian, until the lawyer decides', () => {
		assert.deepEqual(ACCOUNTS_LEGAL, { inMenu: false, guardianUnderAge: undefined });
		assert.equal(needsGuardian({ birthYear: 2020, year: 2026 }), false);
	});

	it('counts someone who may still be under the age as under it, once an age is set', () => {
		// Born in 2012: 13 or 14 during 2026, so possibly under 14.
		assert.equal(needsGuardian({ birthYear: 2012, year: 2026, underAge: 14 }), true);
		assert.equal(needsGuardian({ birthYear: 2011, year: 2026, underAge: 14 }), false);
	});
});
