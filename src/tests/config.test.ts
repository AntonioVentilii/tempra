import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lastPublishedText, toggleGame } from '#lib/utils/config.utils.js';

describe('toggleGame', () => {
	it('removes a game that is on', () => {
		assert.deepEqual(toggleGame({ games: ['stroop', 'nback'], key: 'stroop' }), ['nback']);
	});

	it('adds a game back in catalog order, wherever it was clicked', () => {
		assert.deepEqual(toggleGame({ games: ['nback', 'trail'], key: 'stroop' }), [
			'stroop',
			'nback',
			'trail'
		]);
	});
});

describe('lastPublishedText', () => {
	it('says nothing before the first publication', () => {
		assert.equal(lastPublishedText({ at: undefined, locale: 'it' }), undefined);
	});

	it('says when, in the locale', () => {
		assert.match(
			lastPublishedText({ at: '2026-12-13T10:00:00Z', locale: 'en' }) ?? '',
			/^Last published 13\/12 \d\d:00$/
		);
	});
});
