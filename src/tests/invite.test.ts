import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Profile, SignIn } from '#lib/types/account.js';
import { inviteLinks, inviteStep, memberName } from '#lib/utils/invite.utils.js';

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
