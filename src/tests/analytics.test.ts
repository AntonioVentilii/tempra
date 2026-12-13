import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
import type { AnalyticsEvent } from '#lib/constants/analytics.constants.js';
import {
	blockSetupOf,
	changedConfigKeys,
	enqueue,
	entryOf,
	knownEvents,
	platformOf,
	roleOf,
	screenClassOf,
	withoutSent
} from '#lib/utils/analytics.utils.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const event = (over: Partial<AnalyticsEvent>): AnalyticsEvent => ({
	id: Math.random().toString(36).slice(2),
	name: 'app_opened',
	occurred_at: '2026-12-13T10:00:00.000Z',
	install_id: 'install',
	session_id: 'session',
	role: 'visitor',
	squad_code: null,
	look: 'base',
	locale: 'it',
	platform: 'web',
	app_version: '0.1.9',
	screen: 'phone',
	props: { entry: 'home' },
	...over
});

const url = (path: string) => new URL(path, 'https://tempra.training');

describe('screenClassOf', () => {
	it('calls a fine pointer a desktop, whatever its size', () => {
		assert.equal(screenClassOf({ shortSide: 400, coarse: false }), 'desktop');
	});

	it('splits touch screens into phones and tablets by the shortest side', () => {
		assert.equal(screenClassOf({ shortSide: 390, coarse: true }), 'phone');
		assert.equal(screenClassOf({ shortSide: 599, coarse: true }), 'phone');
		assert.equal(screenClassOf({ shortSide: 600, coarse: true }), 'tablet');
		assert.equal(screenClassOf({ shortSide: 820, coarse: true }), 'tablet');
	});
});

describe('platformOf', () => {
	it('keeps the platforms it knows and calls anything else the web', () => {
		assert.equal(platformOf('ios'), 'ios');
		assert.equal(platformOf('android'), 'android');
		assert.equal(platformOf('web'), 'web');
		assert.equal(platformOf('electron'), 'web');
	});
});

describe('entryOf', () => {
	it('names the page the app was opened on', () => {
		assert.equal(entryOf(url('/')), 'home');
		assert.equal(entryOf(url('/athlete?code=ABCDEF')), 'athlete');
		assert.equal(entryOf(url('/coach')), 'coach');
		assert.equal(entryOf(url('/privacy')), 'other');
	});

	it('tells a language share link from a plain home', () => {
		assert.equal(entryOf(url('/?from=share')), 'share');
		assert.equal(entryOf(url('/?from=elsewhere')), 'home');
	});
});

describe('roleOf', () => {
	const codes = { coachCode: 'COACH1', athleteCode: 'ATHL01' };

	it('takes the role and the squad of the page in use', () => {
		assert.deepEqual(roleOf({ path: '/coach', ...codes }), { role: 'coach', squad_code: 'COACH1' });
		assert.deepEqual(roleOf({ path: '/athlete', ...codes }), {
			role: 'athlete',
			squad_code: 'ATHL01'
		});
	});

	it('is a visitor anywhere else, or without a squad on that side', () => {
		assert.deepEqual(roleOf({ path: '/', ...codes }), { role: 'visitor', squad_code: null });
		assert.deepEqual(roleOf({ path: '/coach', athleteCode: 'ATHL01' }), {
			role: 'visitor',
			squad_code: null
		});
	});
});

describe('changedConfigKeys', () => {
	it('lists only the parameters that changed, arrays by content', () => {
		const after = {
			...DEFAULT_SQUAD_CONFIG,
			difficulty: 4 as const,
			games: [...DEFAULT_SQUAD_CONFIG.games]
		};

		assert.deepEqual(changedConfigKeys({ before: DEFAULT_SQUAD_CONFIG, after }), ['difficulty']);
		assert.deepEqual(
			changedConfigKeys({ before: DEFAULT_SQUAD_CONFIG, after: { ...after, games: ['trail'] } }),
			['difficulty', 'games']
		);
	});
});

describe('blockSetupOf', () => {
	it('counts the games and leaves the coach message out', () => {
		const setup = blockSetupOf({ ...DEFAULT_SQUAD_CONFIG, message: 'Forza Giulia' });

		assert.equal(setup.games, DEFAULT_SQUAD_CONFIG.games.length);
		assert.equal(JSON.stringify(setup).includes('Giulia'), false);
	});
});

describe('the device queue', () => {
	it('keeps only the newest events past the cap', () => {
		const queue = [event({ id: 'a' }), event({ id: 'b' })];

		assert.deepEqual(
			enqueue({ queue, event: event({ id: 'c' }), max: 2 }).map(({ id }) => id),
			['b', 'c']
		);
	});

	it('drops what the server took and keeps what came in meanwhile', () => {
		const sent = [event({ id: 'a' }), event({ id: 'b' })];
		const queue = [...sent, event({ id: 'c' })];

		assert.deepEqual(
			withoutSent({ queue, sent }).map(({ id }) => id),
			['c']
		);
		// Sending the same batch twice changes nothing the second time.
		assert.deepEqual(
			withoutSent({ queue: withoutSent({ queue, sent }), sent }).map(({ id }) => id),
			['c']
		);
	});

	it('reads back only a list of events, whatever storage holds', () => {
		assert.deepEqual(knownEvents(undefined), []);
		assert.deepEqual(knownEvents('broken'), []);
		assert.deepEqual(knownEvents({ id: 'a' }), []);
		assert.deepEqual(
			knownEvents([null, 7, 'x', { name: 'app_opened' }, event({ id: 'a' })]).map(({ id }) => id),
			['a']
		);
	});

	it('forgets events whose name left the catalog', () => {
		const stale = { ...event({ id: 'old' }), name: 'retired_event' } as unknown;

		assert.deepEqual(
			knownEvents([event({ id: 'a' }), stale as AnalyticsEvent]).map(({ id }) => id),
			['a']
		);
	});
});
