import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SquadConfig } from '#lib/types/config.js';
import {
	knownProgram,
	lastPublishedText,
	normaliseConfig,
	programOverrides,
	toggleGame
} from '#lib/utils/config.utils.js';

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

describe('normaliseConfig', () => {
	// As a row stores it: JSON the types know nothing about.
	const stored = (json: string): Partial<SquadConfig> => JSON.parse(json);

	it('fills what a row lacks from the defaults', () => {
		assert.deepEqual(normaliseConfig({}), DEFAULT_SQUAD_CONFIG);
		assert.deepEqual(normaliseConfig({ difficulty: 5, message: 'Forza' }), {
			...DEFAULT_SQUAD_CONFIG,
			difficulty: 5,
			message: 'Forza'
		});
	});

	it('leaves out a game it does not know, and keeps the others in their order', () => {
		assert.deepEqual(normaliseConfig(stored('{"games":["trail","simon","stroop"]}')).games, [
			'trail',
			'stroop'
		]);
	});

	it('plays the default games when the row holds no list', () => {
		assert.deepEqual(
			normaliseConfig(stored('{"games":"stroop"}')).games,
			DEFAULT_SQUAD_CONFIG.games
		);
	});

	it('starts from the default look when it does not know the one stored', () => {
		assert.equal(normaliseConfig(stored('{"look":"retro"}')).look, DEFAULT_SQUAD_CONFIG.look);
	});

	it('falls back to the default for a block it cannot run', () => {
		for (const row of [
			'{"rounds":500}',
			'{"difficulty":7}',
			'{"difficulty":2.5}',
			'{"difficulty":"3"}',
			'{"block_duration_s":3}',
			'{"block_duration_s":36000}',
			'{"game_duration_s":0}',
			'{"game_duration_s":3600}'
		]) {
			assert.deepEqual(normaliseConfig(stored(row)), DEFAULT_SQUAD_CONFIG, row);
		}
	});
});
