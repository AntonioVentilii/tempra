import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import type { SquadConfig } from '#lib/types/config.js';
import {
	knownProgram,
	lastPublishedText,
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

// The database cannot import the defaults, so a migration repeats them: they must match.
describe('DEFAULT_SQUAD_CONFIG', () => {
	it('is what default_squad_config() starts a squad with, except the look', () => {
		const migrations = new URL('../../supabase/migrations/', import.meta.url);
		const latest = readdirSync(migrations)
			.sort()
			.reverse()
			.map((file) => readFileSync(new URL(file, migrations), 'utf8'))
			.find((sql) => sql.includes('function public.default_squad_config()'));
		const fields = /jsonb_build_object\(\n([\s\S]*?)\n\s*\);/.exec(latest ?? '')?.[1] ?? '';
		// One field per line, `'name', value`: the same as JSON but for the quotes and the arrays.
		const json = fields
			.replace(/jsonb_build_array\(([^)]*)\)/g, '[$1]')
			.replaceAll("'", '"')
			.replace(/^(\s*"\w+"),/gm, '$1:');

		assert.deepEqual(
			{ ...JSON.parse(`{${json}}`), look: DEFAULT_SQUAD_CONFIG.look },
			DEFAULT_SQUAD_CONFIG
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
