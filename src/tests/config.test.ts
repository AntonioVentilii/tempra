import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SquadConfig } from '#lib/types/config.js';
import { knownProgram, lastPublishedText, toggleGame } from '#lib/utils/config.utils.js';

type Program = Pick<SquadConfig, 'game_order' | 'block_mode' | 'rounds'>;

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

describe('knownProgram', () => {
	it('keeps a program the app knows', () => {
		const program = { game_order: 'random', block_mode: 'rounds', rounds: 5 } as const;
		assert.deepEqual(knownProgram(program), program);
	});

	it('falls back to the default for values it does not know', () => {
		// As a hand-written row stores them: JSON the types know nothing about.
		const unknown: Program = JSON.parse('{"game_order":"shuffled","block_mode":"laps","rounds":0}');
		assert.deepEqual(knownProgram(unknown), {
			game_order: 'set',
			block_mode: 'time',
			rounds: 2
		});
	});

	it('does not run a block for hours', () => {
		assert.equal(knownProgram({ game_order: 'set', block_mode: 'rounds', rounds: 500 }).rounds, 2);
	});

	it('fills a config saved before the program fields', () => {
		const old: Program = JSON.parse('{}');
		assert.deepEqual(knownProgram(old), { game_order: 'set', block_mode: 'time', rounds: 2 });
	});
});
