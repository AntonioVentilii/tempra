import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Profile, SignIn } from '#lib/types/account.js';
import { inviteLinks, inviteStep, memberName } from '#lib/utils/invite.utils.js';
import { athletePath, coachPath, invitePath } from '#lib/utils/paths.utils.js';
import { qrPath } from '#lib/utils/qr.utils.js';

describe('invitePath / athletePath', () => {
	it('opens the join page with the token, the athlete page with the code', () => {
		assert.equal(invitePath('ab12'), '/join?invite=ab12');
		assert.equal(athletePath('TESTSQ'), '/athlete?code=TESTSQ');
		assert.equal(coachPath({ code: 'TESTSQ', key: 'k1' }), '/coach?code=TESTSQ&key=k1');
	});
});

describe('inviteLinks', () => {
	it('gives the whole address of each live link', () => {
		assert.deepEqual(
			inviteLinks({ origin: 'https://tempra.training', invites: { athlete: 'ab12' } }),
			{
				athlete: 'https://tempra.training/join?invite=ab12'
			}
		);
	});
});

describe('memberName', () => {
	it('says the profile name, or a word for none', () => {
		assert.equal(memberName({ name: 'Bea', locale: 'it' }), 'Bea');
		assert.equal(memberName({ name: null, locale: 'it' }), 'Senza nome');
	});
});

describe('inviteStep', () => {
	const invite = {
		name: 'Velocisti',
		role: 'athlete',
		coach: 'Olga',
		switches: false,
		current_coach: null
	} as const;
	const profile: Profile = { handle: 'giulia', displayName: undefined, birthYear: undefined };
	const signedIn: SignIn = { status: 'signed-in', userId: 'u', email: undefined };
	const read = { invite: true, profile: true };
	const ready = { invite, signIn: signedIn, profile, read, waiting: false };

	it('waits while the link or who is signed in is read', () => {
		assert.equal(inviteStep({ ...ready, read: { invite: false, profile: true } }), 'reading');
		assert.equal(inviteStep({ ...ready, signIn: { status: 'unknown' } }), 'reading');
		assert.equal(inviteStep({ ...ready, read: { invite: true, profile: false } }), 'reading');
	});

	it('says a link that no longer works, whoever opens it', () => {
		assert.equal(inviteStep({ ...ready, invite: undefined }), 'gone');
		assert.equal(
			inviteStep({ ...ready, invite: undefined, signIn: { status: 'signed-out' } }),
			'gone'
		);
	});

	it('asks to sign in, then for a name, then to join', () => {
		assert.equal(inviteStep({ ...ready, signIn: { status: 'signed-out' } }), 'sign-in');
		assert.equal(inviteStep({ ...ready, profile: undefined }), 'profile');
		assert.equal(inviteStep(ready), 'ready');
	});

	it('waits for the coach once a full squad has the request', () => {
		assert.equal(inviteStep({ ...ready, waiting: true }), 'waiting');
	});
});

describe('qrPath', () => {
	it('draws a square code with its finders inside four modules of quiet zone', () => {
		const { size, path } = qrPath('https://tempra.training/join?invite=ab12');
		const modules = size - 8;
		assert.ok(modules >= 21 && (modules - 17) % 4 === 0, String(size));
		// The top-left finder's corner module is dark, right past the quiet zone.
		assert.ok(path.startsWith('M4 4h1v1h-1z'));
	});
});
