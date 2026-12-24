import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SignIn } from '#lib/types/account.js';
import {
	isValidHandle,
	nativeSignIn,
	normaliseHandle,
	profileName,
	providerReturnError,
	providerState,
	reachableCoachSession,
	shownQuestion,
	signedInUserId
} from '#lib/utils/account.utils.js';

describe('normaliseHandle / isValidHandle', () => {
	it('stores a handle trimmed and in lower case', () => {
		assert.equal(normaliseHandle('  Giulia_R '), 'giulia_r');
	});

	it('takes 3 to 20 lowercase letters, digits, dots or underscores', () => {
		for (const handle of ['abc', 'giulia.r', 'g_99', 'a'.repeat(20)]) {
			assert.equal(isValidHandle(handle), true, handle);
		}
	});

	it('refuses a handle too short, too long, with spaces, capitals or other signs', () => {
		for (const handle of ['ab', 'a'.repeat(21), 'giu lia', 'Giulia', 'giulia!', 'gìulia', '']) {
			assert.equal(isValidHandle(handle), false, handle);
		}
	});
});

describe('profileName', () => {
	it('is the display name, else the handle', () => {
		assert.equal(
			profileName({ handle: 'giulia', displayName: 'Giulia', birthYear: undefined }),
			'Giulia'
		);
		assert.equal(
			profileName({ handle: 'giulia', displayName: undefined, birthYear: undefined }),
			'giulia'
		);
	});
});

describe('signedInUserId', () => {
	it('is the user id while someone is signed in, and nothing otherwise', () => {
		assert.equal(
			signedInUserId({ status: 'signed-in', userId: 'user-1', email: undefined }),
			'user-1'
		);
		assert.equal(signedInUserId({ status: 'signed-out' }), undefined);
		assert.equal(signedInUserId({ status: 'unknown' }), undefined);
	});
});

describe('reachableCoachSession', () => {
	const keyed = { code: 'ABCDEF', name: 'Velocisti', coach_key: 'key' };
	const owned = { code: 'ABCDEF', name: 'Velocisti', account: 'user-1' };
	const signedIn = (userId: string): SignIn => ({ status: 'signed-in', userId, email: undefined });

	it('keeps a squad reached with its key, whoever is signed in', () => {
		for (const signIn of [{ status: 'signed-out' } as const, signedIn('user-2')]) {
			assert.equal(reachableCoachSession({ session: keyed, signIn, pending: false }), keyed);
		}
	});

	it('shows a squad of an account while that account is in, or may still be', () => {
		assert.equal(
			reachableCoachSession({ session: owned, signIn: signedIn('user-1'), pending: false }),
			owned
		);
		assert.equal(
			reachableCoachSession({ session: owned, signIn: { status: 'unknown' }, pending: true }),
			owned
		);
	});

	it('hides it signed out or with another account', () => {
		assert.equal(
			reachableCoachSession({ session: owned, signIn: { status: 'signed-out' }, pending: false }),
			undefined
		);
		assert.equal(
			reachableCoachSession({ session: owned, signIn: signedIn('user-2'), pending: false }),
			undefined
		);
	});
});

describe('providerState', () => {
	it('is unknown until the availability is read, then on or coming soon', () => {
		assert.equal(providerState({ providers: undefined, provider: 'google' }), 'unknown');
		const providers = { apple: false, google: true };
		assert.equal(providerState({ providers, provider: 'google' }), 'on');
		assert.equal(providerState({ providers, provider: 'apple' }), 'soon');
	});
});

describe('providerReturnError', () => {
	it('names a provider already tied elsewhere, and any other failure in general', () => {
		assert.equal(providerReturnError('identity_already_exists'), 'account.error.linked.elsewhere');
		assert.equal(providerReturnError('access_denied'), 'account.error.provider');
		assert.equal(providerReturnError(null), 'account.error.provider');
	});
});

describe('nativeSignIn', () => {
	it('signs in with Google through the phone in the Android and iOS apps', () => {
		for (const platform of ['android', 'ios']) {
			assert.equal(nativeSignIn({ provider: 'google', platform }), 'google', platform);
		}
	});

	it('leaves for the page of a provider with no sign-in of its own on the phone', () => {
		assert.equal(nativeSignIn({ provider: 'apple', platform: 'ios' }), undefined);
		assert.equal(nativeSignIn({ provider: 'apple', platform: 'android' }), undefined);
	});

	it('always leaves for the provider page on the web', () => {
		assert.equal(nativeSignIn({ provider: 'google', platform: 'web' }), undefined);
		assert.equal(nativeSignIn({ provider: 'apple', platform: 'web' }), undefined);
	});
});

describe('shownQuestion', () => {
	it('records a logged question as its key and version, the shape check_shown accepts', () => {
		assert.equal(shownQuestion('invite.history'), 'invite.history@1');
		assert.match(shownQuestion('account.coach.history'), /^[a-z0-9._-]{1,72}@[0-9]{1,4}$/);
	});
});
