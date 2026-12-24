import type { SquadPresence } from '#lib/types/presence.js';
import type { RemoteResult } from '#lib/types/result.js';
import type { AthleteSummary } from '#lib/types/roster.js';
import {
	athleteSlotOf,
	buildRoster,
	inBlockCount,
	rankedByIndex,
	statusTextOf,
	trendOf
} from '#lib/utils/roster.utils.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const row = (over: Partial<RemoteResult>): RemoteResult => ({
	id: Math.random().toString(36).slice(2),
	code: 'ABCDEF',
	athlete: 'Giulia',
	game: 'block',
	difficulty: 3,
	score: 100,
	accuracy: 0.8,
	mean_rt_ms: 700,
	trials: 20,
	duration_ms: 90000,
	params: { index: 70 },
	created_at: '2026-10-24T10:00:00Z',
	...over
});

const presence = (over: Partial<SquadPresence>): SquadPresence => ({
	role: 'athlete',
	name: 'Giulia',
	status: 'idle',
	since: '2026-10-24T11:00:00Z',
	...over
});

describe('trendOf', () => {
	it('needs six points before calling a trend', () => {
		assert.equal(trendOf([50, 60, 70, 80, 90]), 'flat');
	});

	it('compares the last three with the three before', () => {
		assert.equal(trendOf([50, 50, 50, 60, 60, 60]), 'up');
		assert.equal(trendOf([60, 60, 60, 50, 50, 50]), 'down');
		assert.equal(trendOf([60, 60, 60, 61, 60, 62]), 'flat');
	});
});

describe('buildRoster', () => {
	const results: RemoteResult[] = [
		row({
			athlete: 'Giulia',
			created_at: '2026-10-24T10:30:00Z',
			params: { index: 80 },
			accuracy: 0.9
		}),
		row({
			athlete: 'Marco',
			created_at: '2026-10-24T10:20:00Z',
			params: { index: 55 },
			accuracy: 0.6
		}),
		row({
			athlete: 'Giulia',
			created_at: '2026-10-24T10:00:00Z',
			params: { index: 60 },
			accuracy: 0.7
		})
	];

	it('groups newest-first results per athlete and keeps indices chronological', () => {
		const roster = buildRoster({ results, presences: [], totals: [] });
		const giulia = roster.find((a) => a.name === 'Giulia');
		assert.ok(giulia);
		assert.deepEqual(giulia.indices, [60, 80]);
		assert.equal(giulia.lastIndex, 80);
		assert.equal(giulia.meanIndex, 70);
		assert.equal(giulia.lastAt, '2026-10-24T10:30:00Z');
		assert.ok(Math.abs(giulia.meanAccuracy - 0.8) < 1e-9);
	});

	it('takes XP and the block count from the totals over every result, not the window', () => {
		// The window holds 2 of Giulia's blocks; the server counted 40 over every result.
		const totals = [{ athlete: 'Giulia', xp: 9_000, blocks: 40 }];
		const [giulia] = buildRoster({ results, presences: [], totals });
		assert.equal(giulia.xp, 9_000);
		assert.equal(giulia.blocks, 40);
		assert.equal(buildRoster({ results: [], presences: [presence({})], totals: [] })[0].xp, 0);
	});

	it('lists an athlete whose results all fall before the window', () => {
		const totals = [{ athlete: 'Anna', xp: 3_000, blocks: 12 }];
		const anna = buildRoster({ results: [], presences: [], totals }).find((a) => a.name === 'Anna');
		assert.ok(anna);
		assert.equal(anna.blocks, 12);
		assert.equal(anna.lastIndex, undefined);
	});

	it('lists a present athlete with no blocks yet and puts a block, then online, then away first', () => {
		const presences = [
			presence({ name: 'Sara', status: 'block', game: 'stroop' }),
			presence({ name: 'Marco' }),
			presence({ role: 'coach', name: 'Coach' })
		];
		const roster = buildRoster({ results, presences, totals: [] });
		assert.deepEqual(
			roster.map((a) => [a.name, a.status]),
			[
				['Sara', 'block'],
				['Marco', 'online'],
				['Giulia', 'offline']
			]
		);
		assert.equal(roster[0].blocks, 0);
		assert.equal(roster[0].presence?.game, 'stroop');
		assert.ok(!roster.some((a) => a.name === 'Coach'));
		assert.equal(inBlockCount(roster), 1);
	});

	it('shows the block of an athlete with another device open', () => {
		const devices = [
			presence({ name: 'Sara' }),
			presence({ name: 'Sara', status: 'block', game: 'stroop' })
		];
		const roster = buildRoster({ results: [], presences: devices, totals: [] });
		assert.deepEqual(
			roster.map((a) => [a.name, a.status, a.presence?.game]),
			[['Sara', 'block', 'stroop']]
		);
		assert.equal(inBlockCount(roster), 1);
	});

	it('says where an athlete is, and which game a block is on', () => {
		const [sara, marco, giulia] = buildRoster({
			results,
			totals: [],
			presences: [
				presence({ name: 'Sara', status: 'block', game: 'stroop' }),
				presence({ name: 'Marco' })
			]
		});
		assert.equal(statusTextOf({ athlete: sara, locale: 'it' }), 'In blocco: Stroop');
		assert.equal(statusTextOf({ athlete: marco, locale: 'en' }), 'Online');
		assert.equal(statusTextOf({ athlete: giulia, locale: 'it' }), 'Offline');
	});
});

describe('rankedByIndex', () => {
	it('ranks by the latest index, those without a block last and in their order', () => {
		const athlete = (name: string, lastIndex: number | undefined): AthleteSummary => ({
			name,
			lastIndex,
			blocks: 0,
			lastAt: undefined,
			meanAccuracy: 0,
			meanIndex: 0,
			indices: [],
			trend: 'flat',
			xp: 0,
			presence: undefined,
			status: 'offline'
		});
		const ranked = rankedByIndex([
			athlete('Anna', undefined),
			athlete('Luca', 70),
			athlete('Sara', undefined),
			athlete('Giulia', 82)
		]);
		assert.deepEqual(
			ranked.map(({ name }) => name),
			['Giulia', 'Luca', 'Anna', 'Sara']
		);
	});
});

describe('athleteSlotOf', () => {
	const names = ['Giulia', 'Marco', 'Sara', 'Luca', 'Anna', 'Paolo', 'Elena', 'Davide', 'Zoë'];
	const slotOf = (name: string) => athleteSlotOf({ name, slots: 6 });

	it('picks one of the slots and tells names apart', () => {
		assert.ok(names.map(slotOf).every((slot) => Number.isInteger(slot) && slot >= 0 && slot < 6));
		assert.ok(new Set(names.map(slotOf)).size > 1);
	});

	it('gives a name the same slot on every device', () => {
		assert.equal(slotOf('Giulia'), 4);
	});
});
