import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_LOOK } from '#lib/constants/looks.constants.js';
import { LOOKS } from '#lib/types/look.js';
import { followingViews, knownLook } from '#lib/utils/look.utils.js';

describe('knownLook', () => {
	it('names every registered look', () => {
		for (const id of LOOKS) {
			assert.equal(knownLook(id), id);
		}
	});

	it('names no look for an unknown or missing value', () => {
		assert.equal(knownLook('neon'), undefined);
		assert.equal(knownLook(''), undefined);
		assert.equal(knownLook(null), undefined);
		assert.equal(knownLook(7), undefined);
	});

	it('has a default among the looks', () => {
		assert.ok(LOOKS.includes(DEFAULT_LOOK));
	});
});

describe('followingViews', () => {
	const fallback = { home: 'base home', summary: 'base summary' };
	const entries: Record<'base' | 'other', Partial<typeof fallback>> = {
		base: fallback,
		other: { home: 'other home' }
	};

	it('gives the current look its own views and the fallback for the rest', () => {
		const views = followingViews({ entries, fallback, current: () => 'other' });
		assert.equal(views.home, 'other home');
		assert.equal(views.summary, 'base summary');
	});

	it('follows a change of look on the next read, also through a spread or a destructuring', () => {
		let look: 'base' | 'other' = 'base';
		const views = followingViews({ entries, fallback, current: () => look });
		assert.equal(views.home, 'base home');
		look = 'other';
		assert.equal(views.home, 'other home');
		const { home, summary } = views;
		assert.deepEqual({ home, summary }, { home: 'other home', summary: 'base summary' });
		assert.deepEqual({ ...views }, { home: 'other home', summary: 'base summary' });
	});
});
