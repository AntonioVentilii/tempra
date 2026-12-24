import {
	ANALYTICS_BATCH_MAX,
	ANALYTICS_EVENTS,
	ANALYTICS_RETENTION_MONTHS,
	type AnalyticsEvent
} from '#lib/constants/analytics.constants.js';
import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
import { ANALYTICS_PLATFORMS, ANALYTICS_ROLES, SCREEN_CLASSES } from '#lib/types/analytics.js';
import {
	blockSetupOf,
	entryOf,
	knownEvents,
	platformOf,
	publishedConfigOf,
	roleOf,
	screenClassOf
} from '#lib/utils/analytics.utils.js';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const event = (over: Partial<AnalyticsEvent>): AnalyticsEvent => ({
	id: Math.random().toString(36).slice(2),
	name: 'app_opened',
	occurred_at: '2026-12-13T10:00:00.000Z',
	install_id: 'install',
	session_id: 'session',
	role: 'visitor',
	squad_code: null,
	look: 'essenziale',
	locale: 'it',
	platform: 'web',
	app_version: '0.1.9',
	screen: 'phone',
	props: { entry: 'home' },
	...over
});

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
		assert.equal(entryOf('/'), 'home');
		assert.equal(entryOf('/athlete'), 'athlete');
		assert.equal(entryOf('/coach'), 'coach');
		assert.equal(entryOf('/privacy'), 'other');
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

describe('publishedConfigOf', () => {
	it('lists only the parameters that changed, arrays by content', () => {
		const after = {
			...DEFAULT_SQUAD_CONFIG,
			difficulty: 4 as const,
			games: [...DEFAULT_SQUAD_CONFIG.games]
		};

		assert.deepEqual(publishedConfigOf({ before: DEFAULT_SQUAD_CONFIG, after }), {
			changed: ['difficulty'],
			...blockSetupOf(after)
		});
		assert.deepEqual(
			publishedConfigOf({ before: DEFAULT_SQUAD_CONFIG, after: { ...after, games: ['trail'] } })
				.changed,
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

	it('gives the length a block by rounds is set to last', () => {
		const setup = blockSetupOf({
			...DEFAULT_SQUAD_CONFIG,
			games: ['stroop'],
			block_mode: 'rounds',
			rounds: 3,
			game_duration_s: 20
		});

		assert.equal(setup.block_duration_s, Math.round(3 * (20 + 1.5)));
	});
});

describe('knownEvents', () => {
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
		const stale = { ...event({ id: 'old' }), name: 'retired_event' };

		assert.deepEqual(
			knownEvents([event({ id: 'a' }), stale]).map(({ id }) => id),
			['a']
		);
	});
});

// The database cannot import the catalog, so the migration repeats some lists: they must match.
describe('the migration mirrors the catalog', () => {
	const migrations = new URL('../../supabase/migrations/', import.meta.url);
	const newestFirst = readdirSync(migrations)
		.sort()
		.reverse()
		.map((file) => readFileSync(new URL(file, migrations), 'utf8'))
		.filter((text) => text.includes('public.analytics_events'));
	// The last word on each point: a migration that adds an event says nothing about the others.
	const lastWith = (marker: string) =>
		newestFirst.find((text) => text.includes(marker)) ??
		assert.fail(`no ${marker} in the migrations`);
	const listAfter = (marker: string) => {
		const sql = lastWith(marker);
		const from = sql.indexOf(marker) + marker.length;
		const list = sql.slice(from, sql.indexOf(')', from));

		return [...list.matchAll(/'([^']+)'/g)].map(([, value]) => value).sort();
	};

	it('accepts exactly the events of ANALYTICS_EVENTS', () => {
		assert.deepEqual(listAfter('check (name in ('), [...ANALYTICS_EVENTS].sort());
	});

	it('accepts exactly the roles, platforms and screen classes of the types', () => {
		assert.deepEqual(listAfter('check (role in ('), [...ANALYTICS_ROLES].sort());
		assert.deepEqual(listAfter('check (platform in ('), [...ANALYTICS_PLATFORMS].sort());
		assert.deepEqual(listAfter('check (screen in ('), [...SCREEN_CLASSES].sort());
	});

	it('keeps events as long as the privacy copy says', () => {
		assert.match(
			lastWith('delete from public.analytics_events where occurred_at'),
			new RegExp(`interval '${ANALYTICS_RETENTION_MONTHS} months'`)
		);
	});

	it('takes as many events per call as the client sends', () => {
		assert.match(
			lastWith('jsonb_array_length(p_events) >'),
			new RegExp(`jsonb_array_length\\(p_events\\) > ${ANALYTICS_BATCH_MAX}\\b`)
		);
	});
});
