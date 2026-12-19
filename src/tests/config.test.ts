import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lastPublishedText, programOverrides, toggleGame } from '#lib/utils/config.utils.js';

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

describe('programOverrides', () => {
	it("keeps only the fields an athlete's program changes, games compared by their list", () => {
		const program = {
			...DEFAULT_SQUAD_CONFIG,
			difficulty: 5 as const,
			games: [...DEFAULT_SQUAD_CONFIG.games]
		};

		assert.deepEqual(programOverrides({ base: DEFAULT_SQUAD_CONFIG, program }), { difficulty: 5 });
		assert.deepEqual(
			programOverrides({ base: DEFAULT_SQUAD_CONFIG, program: DEFAULT_SQUAD_CONFIG }),
			{}
		);
		assert.deepEqual(
			programOverrides({
				base: DEFAULT_SQUAD_CONFIG,
				program: { ...DEFAULT_SQUAD_CONFIG, games: ['stroop'] }
			}),
			{ games: ['stroop'] }
		);
	});
});
