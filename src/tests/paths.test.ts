import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { athletePath, coachPath, invitePath } from '#lib/utils/paths.utils.js';

describe('invitePath / athletePath', () => {
	it('opens the join page with the token, the athlete page with the code', () => {
		assert.equal(invitePath('ab12'), '/join?invite=ab12');
		assert.equal(athletePath('TESTSQ'), '/athlete?code=TESTSQ');
		assert.equal(coachPath({ code: 'TESTSQ', key: 'k1' }), '/coach?code=TESTSQ&key=k1');
	});
});
