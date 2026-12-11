import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LEGAL_EMAIL } from '#lib/constants/legal.constants.js';
import { isLegalDraft, legalValues } from '#lib/utils/legal.utils.js';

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
