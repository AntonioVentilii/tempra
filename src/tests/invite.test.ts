import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Profile, SignIn } from '#lib/types/account.js';
import type { SquadMember, SquadPeople } from '#lib/types/config.js';
import {
	athletesIn,
	canRemove,
	hasFreeSeat,
	invitePath,
	inviteStep
} from '#lib/utils/invite.utils.js';
import { qrPath } from '#lib/utils/qr.utils.js';

const member = (over: Partial<SquadMember>): SquadMember => ({
	user_id: 'u',
	name: 'Giulia',
	role: 'athlete',
	owner: false,
	since: '2026-12-15T10:00:00Z',
	...over
});

const people = (over: Partial<SquadPeople>): SquadPeople => ({
	seats: 2,
	owner: true,
	invites: {},
	members: [member({ role: 'coach', owner: true }), member({}), member({})],
	requests: [],
	...over
});

describe('invitePath', () => {
	it('opens the join page with the token', () => {
		assert.equal(invitePath('ab12'), '/join?invite=ab12');
	});
});

describe('athletesIn / hasFreeSeat', () => {
	it('counts only the athletes against the seats', () => {
		assert.equal(athletesIn(people({})), 2);
		assert.equal(hasFreeSeat(people({})), false);
		assert.equal(hasFreeSeat(people({ seats: 3 })), true);
	});
});

describe('canRemove', () => {
	it('lets any coach take out an athlete', () => {
		assert.equal(canRemove({ member: member({}), people: { owner: false } }), true);
	});

	it('lets only the owner take out another coach', () => {
		const coach = member({ role: 'coach' });
		assert.equal(canRemove({ member: coach, people: { owner: true } }), true);
		assert.equal(canRemove({ member: coach, people: { owner: false } }), false);
	});

	it('never takes out the owner', () => {
		const owner = member({ role: 'coach', owner: true });
		assert.equal(canRemove({ member: owner, people: { owner: true } }), false);
	});
});

describe('inviteStep', () => {
	const invite = { name: 'Velocisti', role: 'athlete' } as const;
	const profile: Profile = { handle: 'giulia', displayName: undefined, birthYear: undefined };
	const signedIn: SignIn = { status: 'signed-in', userId: 'u', email: undefined };
	const read = { invite: true, profile: true };
	const ready = { invite, signIn: signedIn, profile, read, requested: false };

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
		assert.equal(inviteStep({ ...ready, requested: true }), 'requested');
	});
});

describe('qrPath', () => {
	it('draws a square code with its three finders', () => {
		const { size, path } = qrPath('https://tempra.training/join?invite=ab12');
		assert.ok(size >= 21 && (size - 17) % 4 === 0, String(size));
		// The top-left finder's corner module is dark.
		assert.ok(path.startsWith('M0 0h1v1h-1z'));
	});
});
