import { expect, type Page, type Route, type WebSocketRoute } from '@playwright/test';
import type { ProfileRow, SignInProvider } from '#lib/types/account.js';
import type {
	MyAthletes,
	MyCoach,
	MyInvite,
	MySquad,
	SquadConfig,
	SquadInvite,
	SquadMember,
	SquadPeople,
	SquadPerson,
	SquadRole
} from '#lib/types/config.js';
import type { ProgressRow } from '#lib/types/result.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import { skipLookOffer } from './look';

/**
 * Intercepts every call to the Supabase project so specs run without network
 * and never write to the live database. RPC bodies mirror what PostgREST
 * returns for the SECURITY DEFINER functions in supabase/migrations/; the
 * Realtime socket accepts every join and push, records what the page
 * broadcasts and plays back the signals other devices would send, all empty: no page reads what they carry.
 */
export const SQUAD_CODE = 'TESTSQ';
export const SQUAD_NAME = 'Test squad';
export const COACH_KEY = 'test-coach-key';

export const defaultConfig = {
	difficulty: 3,
	games: ['stroop', 'gonogo', 'nback', 'flanker', 'math', 'trail'],
	game_order: 'set',
	block_mode: 'time',
	block_duration_s: 60,
	rounds: 2,
	game_duration_s: 20,
	time_pressure: true,
	distractors: false,
	penalty_on_error: true,
	auto_adapt: false,
	message: ''
};

export interface MockState {
	config: Record<string, unknown>;
	updated_at: string;
	results: Record<string, unknown>[];
	/** Every function called; `signedIn` when the request carried the signed-in person's token. */
	calls: { fn: string; body: Record<string, unknown>; signedIn: boolean }[];
	squadDeleted: boolean;
	/** Rows `track_events` accepted, as `analytics_events` would hold them. */
	events: Record<string, unknown>[];
	/** While set, `list_results` answers with the rows it saw on arrival only once this resolves. */
	holdListResults?: Promise<void>;
	/** The profile `save_profile` stored for the signed-in person, as `my_profile` answers it. */
	profile?: ProfileRow;
	/** The signed-in person's progress, as `my_progress` answers it; their blocks add to it. */
	progress?: ProgressRow;
	/** The signed-in person's squads, as `my_squads` answers them; `create_my_squad` adds one. */
	mine: MySquad[];
	/**
	 * The open squad's people; `squad_people` adds what the database works out (athletes, full,
	 * removable, invitable). The link and answer functions change them.
	 */
	people: Omit<SquadPeople, 'athletes' | 'full' | 'members' | 'invitable'> & {
		members: Omit<SquadMember, 'removable'>[];
		/** The owner's athletes in their other squads, who take seats too. */
		elsewhere: number;
	};
	/** What `invite_squad` says beyond the squad and the role: its coach, and the test person's current one. */
	invite: Pick<SquadInvite, 'coach' | 'switches' | 'current_coach'>;
	/** The test person's coach and wait, as `my_coach` answers them; joining, sharing and leaving change them. */
	coaches: MyCoach[];
	/** The handles `invite_by_handle` knows, with the name each profile shows. */
	handles: Record<string, string>;
	/** The signed-in coach's people outside any squad, as `my_athletes` answers them. */
	athletes: MyAthletes;
	/** What the coach set for each athlete, by user id, as `athlete_program` answers it. */
	programs: Record<string, Partial<SquadConfig>>;
	/** The invites by handle waiting for the test person, as `my_invites` answers them. */
	myInvites: MyInvite[];
	/** Set by `delete_my_account`. */
	accountDeleted: boolean;
	/** The providers Auth's settings say are switched on. */
	providers: Record<SignInProvider, boolean>;
	/** The signed-in person's identities, as `/auth/v1/user` lists them; tying a provider adds one. */
	identities: { identity_id: string; provider: string; identity_data: { email: string } }[];
	/** The provider being tied, from its authorize call until the code comes back. */
	pendingTie?: string;
	/** Realtime topics joined so far, e.g. `realtime:squad:TESTSQ`. */
	joined: string[];
	/** Broadcasts the page sent on the squad topic, decoded. */
	sent: { topic: string; event: string; payload: unknown }[];
	/** Send a signal to every open socket: `config` as the database trigger does (its `updated_at` left out), `result` as an athlete does. */
	signal: (event: 'config' | 'result') => void;
}

// Phoenix protocol, serializer 2.0.0: a text frame is [join_ref, ref, topic, event, payload].
const frame = ({
	joinRef = null,
	ref = null,
	topic,
	event,
	payload
}: {
	joinRef?: string | null;
	ref?: string | null;
	topic: string;
	event: string;
	payload: unknown;
}): string => JSON.stringify([joinRef, ref, topic, event, payload]);

// A client broadcast is a binary frame: kind, five lengths and the payload encoding
// (one byte each), then join_ref, ref, topic, event and metadata, then the JSON payload.
const decodeBroadcast = (data: Buffer): MockState['sent'][number] => {
	const [, joinRefLength, refLength, topicLength, eventLength, metadataLength] = data;
	const topicStart = 7 + joinRefLength + refLength;
	const eventStart = topicStart + topicLength;
	const payloadStart = eventStart + eventLength + metadataLength;

	return {
		topic: data.subarray(topicStart, eventStart).toString(),
		event: data.subarray(eventStart, eventStart + eventLength).toString(),
		payload: JSON.parse(data.subarray(payloadStart).toString())
	};
};

/** The address and code the auth mock signs in with; any other code is refused. */
export const TEST_EMAIL = 'giulia@example.com';
export const TEST_CODE = '12345678';
export const TEST_USER_ID = 'user-1';

// Whether a request carries the token `fakeJwt` signs the test person in with.
const signedInRequest = (route: Route) => {
	const payload = route.request().headers().authorization?.split('.')[1];

	return (
		nonNullish(payload) &&
		(JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub?: string }).sub ===
			TEST_USER_ID
	);
};

// The functions granted to a signed-in person alone, refused before they run to anybody else.
const SIGNED_IN_ONLY = [
	'create_my_squad',
	'my_squads',
	'join_squad',
	'my_coach',
	'share_history',
	'leave_coach',
	'stop_waiting',
	'my_profile',
	'save_profile',
	'my_progress',
	'delete_my_account'
];

// A token shaped like Supabase's (header.payload.signature), valid for an hour from now.
const fakeJwt = () => {
	const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

	return [
		part({ alg: 'HS256', typ: 'JWT' }),
		part({
			sub: TEST_USER_ID,
			email: TEST_EMAIL,
			role: 'authenticated',
			exp: Math.floor(Date.now() / 1000) + 3600
		}),
		'signature'
	].join('.');
};

/** The address a provider signs in as, once tied in a spec. */
export const PROVIDER_EMAIL = 'giulia.r@gmail.com';

const json = (route: Route, body: unknown, status = 200) =>
	route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

const testUser = () => ({
	id: TEST_USER_ID,
	aud: 'authenticated',
	role: 'authenticated',
	email: TEST_EMAIL,
	app_metadata: {},
	user_metadata: {},
	created_at: new Date().toISOString()
});

// A session for the test person, as the verify and token endpoints answer it.
const session = () => ({
	access_token: fakeJwt(),
	token_type: 'bearer',
	expires_in: 3600,
	expires_at: Math.floor(Date.now() / 1000) + 3600,
	refresh_token: 'refresh-1',
	user: testUser()
});

interface AuthCall {
	route: Route;
	url: URL;
	state: MockState;
	body: Record<string, unknown>;
}

const AUTH_ROUTES: Record<string, (call: AuthCall) => Promise<void>> = {
	'/auth/v1/otp': ({ route }) => json(route, {}),
	'/auth/v1/verify': ({ route, body }) =>
		body.token === TEST_CODE
			? json(route, session())
			: json(
					route,
					{ code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' },
					403
				),
	'/auth/v1/logout': ({ route }) => route.fulfill({ status: 204 }),
	'/auth/v1/settings': ({ route, state }) =>
		json(route, { external: { ...state.providers, email: true } }),
	'/auth/v1/user': ({ route, state }) =>
		json(route, { ...testUser(), identities: state.identities }),
	// The provider's own page is skipped: the tie waits, and the page goes straight back with a code.
	'/auth/v1/user/identities/authorize': ({ route, url, state }) => {
		state.pendingTie = url.searchParams.get('provider') ?? undefined;
		const back = new URL('/account?code=tie-code', route.request().frame().url());

		return json(route, { url: back.toString() });
	},
	// The code traded back (PKCE) completes a waiting tie, as the server does.
	'/auth/v1/token': ({ route, url, state }) => {
		if (url.searchParams.get('grant_type') === 'pkce' && nonNullish(state.pendingTie)) {
			state.identities.push({
				identity_id: `id-${state.pendingTie}`,
				provider: state.pendingTie,
				identity_data: { email: PROVIDER_EMAIL }
			});
			state.pendingTie = undefined;
		}

		return json(route, session());
	}
};

// DELETE /auth/v1/user/identities/<id>: unties that identity.
const untie = ({ route, url, state }: AuthCall) => {
	const id = url.pathname.split('/').at(-1);
	state.identities = state.identities.filter((one) => one.identity_id !== id);

	return json(route, {});
};

/**
 * Supabase Auth: the e-mail code (send, verify), sign out, which providers are on, the person and
 * their identities, tying a provider and untying one.
 */
const mockAuth = (route: Route, url: URL, state: MockState) => {
	const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
	const unties =
		route.request().method() === 'DELETE' && url.pathname.startsWith('/auth/v1/user/identities/');
	const handler =
		AUTH_ROUTES[url.pathname] ?? (unties ? untie : () => json(route, { msg: 'not mocked' }, 404));

	return handler({ route, url, state, body });
};

// `squad_people` as the SQL function answers it: the seats taken, whether that is all, who the
// caller may remove, which links they may make (athletes' only in a squad with an owner, which a
// squad opened by its key has not).
const peopleOf = ({ people }: MockState, coachKey?: unknown): SquadPeople => {
	const { elsewhere, ...shown } = people;
	const athletes = elsewhere + people.members.filter((member) => member.role === 'athlete').length;

	return {
		...shown,
		athletes,
		full: athletes >= people.seats,
		invitable: [
			...(isNullish(coachKey) ? (['athlete'] as const) : []),
			...(people.owner ? (['coach'] as const) : [])
		],
		members: people.members.map((member) => ({
			...member,
			removable: !member.owner && (member.role === 'athlete' || people.owner)
		}))
	};
};

// The role a live link of the mock's squad gives, if the token is one.
const inviteRole = (state: MockState, token: unknown): SquadRole | undefined =>
	(Object.entries(state.people.invites) as [SquadRole, string][]).find(
		([, live]) => live === token
	)?.[0];

// The test person's coach once an athlete's link is accepted: active, or waited for when the seats
// are taken; a new wait replaces the one there was, a new coach the one they had.
const takeCoach = (state: MockState, status: MyCoach['status'], sharesHistory: boolean) => {
	const coach = {
		coach: state.invite.coach,
		squad: SQUAD_NAME,
		since: new Date().toISOString(),
		shares_history: sharesHistory,
		status
	};

	state.coaches =
		status === 'waiting'
			? [...state.coaches.filter((one) => one.status !== 'waiting'), coach]
			: [coach];
};

/**
 * `join_squad` for the test person, as the SQL function decides: a coach's link lets them in and
 * goes; an athlete's needs their answer about earlier results, ends the coach they had and lets
 * them in while a seat is free, or leaves them waiting.
 */
const joinSquadRpc = (route: Route, state: MockState, body: Record<string, unknown>) => {
	const role = inviteRole(state, body.p_token);
	const sharesHistory = body.p_shares_history;

	if (isNullish(role)) {
		return json(route, { message: 'unknown invite' }, 400);
	}

	if (role === 'athlete' && typeof sharesHistory !== 'boolean') {
		return json(route, { message: 'history answer required' }, 400);
	}

	const person = { user_id: TEST_USER_ID, name: state.profile?.display_name ?? null };
	const since = new Date().toISOString();

	if (role === 'coach') {
		delete state.people.invites.coach;
	} else if (peopleOf(state).full) {
		state.people.requests.push({ ...person, since });
		takeCoach(state, 'waiting', sharesHistory === true);

		return json(route, [{ code: null, name: SQUAD_NAME, role, status: 'waiting' }]);
	} else {
		takeCoach(state, 'active', sharesHistory === true);
	}

	state.people.members.push({ ...person, role, owner: false, since });
	state.mine.unshift({ code: SQUAD_CODE, name: SQUAD_NAME, role });

	return json(route, [{ code: SQUAD_CODE, name: SQUAD_NAME, role, status: 'member' }]);
};

// The person a handle names, invited into the open squad (a code) or with none.
const inviteHandle = (state: MockState, body: Record<string, unknown>) => {
	const handle = String(body.p_handle).trim().toLowerCase();
	const name = state.handles[handle];

	if (isNullish(name)) {
		return 'unknown';
	}

	// One invite per coach and person: a second one replaces the first.
	const invite = { user_id: `user-${handle}`, name, since: new Date().toISOString() };
	const others = (list: SquadPerson[]) => list.filter((one) => one.user_id !== invite.user_id);

	if (isNullish(body.p_code)) {
		state.athletes.invites = [...others(state.athletes.invites), invite];
	} else {
		state.people.handle_invites = [...others(state.people.handle_invites), invite];
	}

	return 'sent';
};

// The test person's own program, over the squad's while they are one of its athletes.
const ownProgram = ({ people, programs }: MockState): Partial<SquadConfig> | undefined =>
	people.members.some(({ user_id, role }) => user_id === TEST_USER_ID && role === 'athlete')
		? programs[TEST_USER_ID]
		: undefined;

// Without a code the coach acts on their people outside any squad; with one, on the squad's.
const dropInvite = (state: MockState, body: Record<string, unknown>) => {
	const keep = (one: { user_id: string }) => one.user_id !== body.p_user;

	if (isNullish(body.p_code)) {
		state.athletes.invites = state.athletes.invites.filter(keep);
	} else {
		state.people.handle_invites = state.people.handle_invites.filter(keep);
	}

	return null;
};

// What a mocked function gives back; an `Error` is the exception the SQL one raises.
const answerRpc = (route: Route, answer: unknown) =>
	answer instanceof Error ? json(route, { message: answer.message }, 400) : json(route, answer);

// The invites by handle and the coach's people outside any squad.
const HANDLE_RPCS: Record<string, (state: MockState, body: Record<string, unknown>) => unknown> = {
	invite_by_handle: inviteHandle,
	cancel_handle_invite: dropInvite,
	my_athletes: (state) => state.athletes,
	remove_avulso: (state, body) => {
		state.athletes.avulso = state.athletes.avulso.filter((one) => one.user_id !== body.p_user);

		return null;
	},
	admit_waiting: (state, body) => {
		const { seats, athletes, avulso, waiting } = state.athletes;
		const person = waiting.find((one) => one.user_id === body.p_user);

		if (isNullish(person)) {
			return new Error('no request');
		}

		if (athletes >= seats) {
			return new Error('coach full');
		}

		state.athletes = {
			...state.athletes,
			athletes: athletes + 1,
			full: athletes + 1 >= seats,
			avulso: [...avulso, person],
			waiting: waiting.filter((one) => one !== person)
		};

		return null;
	},
	decline_waiting: (state, body) => {
		state.athletes.waiting = state.athletes.waiting.filter((one) => one.user_id !== body.p_user);

		return null;
	},
	my_invites: (state) => state.myInvites,
	athlete_program: (state, body) => state.programs[String(body.p_user)] ?? {},
	set_athlete_program: (state, body) => {
		state.programs[String(body.p_user)] = body.p_program as Partial<SquadConfig>;

		// Only a squad has a channel; nothing in the app reads the program of an athlete with none yet.
		if (nonNullish(body.p_code)) {
			state.updated_at = new Date().toISOString();
			state.signal('config');
		}

		return null;
	},
	answer_invite: (state, body) => {
		if (!state.myInvites.some((one) => one.id === body.p_invite)) {
			return new Error('unknown invite');
		}

		state.myInvites = state.myInvites.filter((one) => one.id !== body.p_invite);

		if (body.p_accept !== true) {
			return 'declined';
		}

		const status = peopleOf(state).full ? 'waiting' : 'active';
		takeCoach(state, status, body.p_shares_history === true);

		return status === 'waiting' ? 'waiting' : 'member';
	}
};

// The coach functions of PR C over the mock's people: links, answers to requests, removals.
const PEOPLE_RPCS: Record<string, (state: MockState, body: Record<string, unknown>) => unknown> = {
	squad_people: (state, body) => peopleOf(state, body.p_coach_key),
	create_squad_invite: (state, body) => {
		state.people.invites[body.p_role as SquadRole] ??= `tok-${String(body.p_role)}`;

		return null;
	},
	revoke_squad_invite: (state, body) => {
		delete state.people.invites[body.p_role as SquadRole];

		return null;
	},
	accept_join_request: (state, body) => {
		const asked = state.people.requests.find((one) => one.user_id === body.p_user);

		if (isNullish(asked)) {
			return new Error('no request');
		}

		if (peopleOf(state).full) {
			return new Error('coach full');
		}

		state.people.requests = state.people.requests.filter((one) => one !== asked);
		state.people.members.push({ ...asked, role: 'athlete', owner: false });

		return null;
	},
	decline_join_request: (state, body) => {
		state.people.requests = state.people.requests.filter((one) => one.user_id !== body.p_user);

		return null;
	},
	remove_squad_member: (state, body) => {
		state.people.members = state.people.members.filter((one) => one.user_id !== body.p_user);

		return null;
	}
};

export const mockSupabase = async (
	page: Page,
	{ lookOffer = false }: { lookOffer?: boolean } = {}
): Promise<MockState> => {
	// "Ti piace così?" opens a modal after a first use: specs about something else see it as already asked.
	if (!lookOffer) {
		await skipLookOffer(page);
	}

	const sockets: WebSocketRoute[] = [];
	const state: MockState = {
		config: { ...defaultConfig },
		updated_at: '2026-10-24T09:00:00.000Z',
		results: [],
		calls: [],
		squadDeleted: false,
		accountDeleted: false,
		providers: { apple: true, google: true },
		identities: [
			{ identity_id: 'id-email', provider: 'email', identity_data: { email: TEST_EMAIL } }
		],
		events: [],
		mine: [],
		people: {
			seats: 30,
			owner: true,
			invites: {},
			members: [],
			requests: [],
			left: [],
			handle_invites: [],
			elsewhere: 0
		},
		handles: {},
		athletes: { seats: 30, athletes: 0, full: false, avulso: [], invites: [], waiting: [] },
		myInvites: [],
		programs: {},
		invite: { coach: 'Olga', switches: false, current_coach: null },
		coaches: [],
		joined: [],
		sent: [],
		signal: (event) => {
			for (const ws of sockets) {
				ws.send(
					frame({
						topic: `realtime:squad:${SQUAD_CODE}`,
						event: 'broadcast',
						payload: { type: 'broadcast', event, payload: {} }
					})
				);
			}
		}
	};

	// No other client listens in a spec, so a client broadcast is only recorded, with no reply.
	await page.routeWebSocket(/\.supabase\.co\/realtime\//, (ws) => {
		sockets.push(ws);
		ws.onMessage((message) => {
			if (typeof message !== 'string') {
				state.sent.push(decodeBroadcast(message));

				return;
			}

			const [joinRef, ref, topic, event] = JSON.parse(message) as [
				string | null,
				string | null,
				string,
				string
			];

			if (event === 'phx_join') {
				state.joined.push(topic);
			}

			ws.send(
				frame({ joinRef, ref, topic, event: 'phx_reply', payload: { status: 'ok', response: {} } })
			);
		});
	});

	// A coach call goes through with the squad's key, or with none from a coach of the squad (the
	// account), as `coached_squad_id` decides; otherwise it is refused.
	const coachRefused = async (route: Route, body: Record<string, unknown>) => {
		const coach =
			body.p_coach_key === COACH_KEY ||
			(isNullish(body.p_coach_key) &&
				signedInRequest(route) &&
				state.mine.some((squad) => squad.code === body.p_code && squad.role === 'coach'));

		if (coach) {
			return false;
		}

		await json(route, { message: 'unauthorized' }, 400);

		return true;
	};

	await page.route('**/*.supabase.co/**', async (route) => {
		const url = new URL(route.request().url());

		if (url.pathname.startsWith('/auth/v1/')) {
			await mockAuth(route, url, state);

			return;
		}

		const fn = url.pathname.split('/rest/v1/rpc/')[1];

		if (!fn) {
			await route.abort();

			return;
		}

		const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
		const signedIn = signedInRequest(route);
		state.calls.push({ fn, body, signedIn });

		if (!signedIn && SIGNED_IN_ONLY.includes(fn)) {
			await json(route, { message: `permission denied for function ${fn}` }, 401);

			return;
		}

		const handleRpc = HANDLE_RPCS[fn];

		if (nonNullish(handleRpc)) {
			// With a squad's code the caller must coach it; with none they act as themselves, signed in.
			if (nonNullish(body.p_code) && (await coachRefused(route, body))) {
				return;
			}

			if (isNullish(body.p_code) && !signedIn) {
				await json(route, { message: 'unauthorized' }, 400);

				return;
			}

			await answerRpc(route, handleRpc(state, body));

			return;
		}

		const peopleRpc = PEOPLE_RPCS[fn];

		if (nonNullish(peopleRpc)) {
			if (!(await coachRefused(route, body))) {
				await answerRpc(route, peopleRpc(state, body));
			}

			return;
		}

		switch (fn) {
			case 'invite_squad': {
				const role = inviteRole(state, body.p_token);
				await json(route, nonNullish(role) ? [{ name: SQUAD_NAME, role, ...state.invite }] : []);

				return;
			}
			case 'join_squad':
				await joinSquadRpc(route, state, body);

				return;
			case 'get_squad':
				if (String(body.p_code).toUpperCase() !== SQUAD_CODE || state.squadDeleted) {
					await json(route, []);

					return;
				}

				await json(route, [
					{
						code: SQUAD_CODE,
						name: SQUAD_NAME,
						config: { ...state.config, ...(signedIn ? ownProgram(state) : {}) },
						updated_at: state.updated_at
					}
				]);

				return;
			case 'create_squad':
				await json(route, [{ code: SQUAD_CODE, coach_key: COACH_KEY, config: state.config }]);

				return;
			case 'create_my_squad':
				state.mine.unshift({ code: SQUAD_CODE, name: String(body.p_name), role: 'coach' });
				await json(route, [{ code: SQUAD_CODE, config: state.config }]);

				return;
			case 'my_squads':
				await json(route, state.mine);

				return;
			case 'update_squad_config':
				if (await coachRefused(route, body)) {
					return;
				}

				state.config = body.p_config as Record<string, unknown>;
				state.updated_at = new Date().toISOString();
				state.signal('config');
				await json(route, [{ config: state.config, updated_at: state.updated_at }]);

				return;
			case 'submit_result':
				if (state.squadDeleted) {
					await json(route, { message: 'unknown squad' }, 400);

					return;
				}

				// Stored once per athlete and device time, like the unique index on results.
				if (
					state.results.some(
						(row) =>
							row.athlete === body.p_athlete &&
							(row.params as { at?: string }).at === (body.p_params as { at?: string }).at
					)
				) {
					await json(route, 'd3b07384-d9a0-4c2e-9f3a-000000000001');

					return;
				}

				state.results.unshift({
					id: `r${state.results.length + 1}`,
					code: SQUAD_CODE,
					athlete: body.p_athlete,
					game: body.p_game,
					difficulty: body.p_difficulty,
					score: body.p_score,
					accuracy: body.p_accuracy,
					mean_rt_ms: body.p_mean_rt_ms,
					trials: body.p_trials,
					duration_ms: body.p_duration_ms,
					params: body.p_params,
					created_at: new Date().toISOString()
				});

				// The result carries the account, which the block counts for (`count_block()`).
				if (signedIn && nonNullish(state.progress)) {
					state.progress = {
						...state.progress,
						xp: state.progress.xp + Number(body.p_score),
						blocks: state.progress.blocks + 1
					};
				}
				await json(route, 'd3b07384-d9a0-4c2e-9f3a-000000000001');

				return;
			case 'my_coach':
				await json(route, state.coaches);

				return;
			case 'share_history':
				state.coaches = state.coaches.map((one) =>
					one.status === 'waiting' ? one : { ...one, shares_history: Boolean(body.p_share) }
				);
				await json(route, null);

				return;
			case 'leave_coach':
				state.coaches = state.coaches.filter((one) => one.status === 'waiting');
				await json(route, null);

				return;
			case 'stop_waiting':
				state.coaches = state.coaches.filter((one) => one.status !== 'waiting');
				await json(route, null);

				return;
			case 'my_profile':
				await json(route, nonNullish(state.profile) ? [state.profile] : []);

				return;
			case 'my_progress':
				await json(route, nonNullish(state.progress) ? [state.progress] : []);

				return;
			case 'save_profile':
				state.profile = {
					handle: String(body.p_handle),
					display_name: (body.p_display_name as string | null) ?? null,
					birth_year: (body.p_birth_year as number | null) ?? null
				};
				await json(route, null);

				return;
			case 'delete_my_account':
				// The account's squads go with it, as the foreign keys do.
				state.profile = undefined;
				state.mine = [];
				state.accountDeleted = true;
				await json(route, null);

				return;
			case 'athlete_totals': {
				if (await coachRefused(route, body)) {
					return;
				}

				// One row per athlete over every result, as the SQL function groups them.
				const byAthlete = new Map<string, { xp: number; blocks: number }>();
				for (const row of state.results) {
					const sum = byAthlete.get(String(row.athlete)) ?? { xp: 0, blocks: 0 };
					byAthlete.set(String(row.athlete), {
						xp: sum.xp + Number(row.score),
						blocks: sum.blocks + 1
					});
				}
				await json(
					route,
					[...byAthlete.entries()].map(([athlete, sum]) => ({ athlete, ...sum }))
				);

				return;
			}
			case 'list_results': {
				if (await coachRefused(route, body)) {
					return;
				}

				const rows = [...state.results];
				await state.holdListResults;
				await json(route, rows);

				return;
			}
			case 'delete_athlete_results': {
				if (await coachRefused(route, body)) {
					return;
				}

				const before = state.results.length;
				state.results = state.results.filter((r) => r.athlete !== body.p_athlete);
				await json(route, before - state.results.length);

				return;
			}
			case 'delete_squad':
				if (await coachRefused(route, body)) {
					return;
				}

				if (!state.people.owner) {
					await json(route, { message: 'unauthorized' }, 400);

					return;
				}

				state.results = [];
				state.squadDeleted = true;
				await json(route, null);

				return;
			case 'track_events': {
				const fresh = (body.p_events as Record<string, unknown>[]).filter(
					(event) => !state.events.some((row) => row.id === event.id)
				);
				state.events.push(...fresh);
				await json(route, fresh.length);

				return;
			}
			case 'forget_analytics': {
				const before = state.events.length;
				state.events = state.events.filter((row) => row.install_id !== body.p_install_id);
				await json(route, before - state.events.length);

				return;
			}
			default:
				await json(route, { message: `unmocked rpc ${fn}` }, 404);
		}
	});

	return state;
};

// The analytics queue is sent every 30 s, when the app goes to the background and when the
// network comes back; going to the background is the one a spec can trigger at once. The footer
// on screen means the layout has mounted, so the opening is already queued.
export const sendToBackground = async (page: Page) => {
	await expect(page.getByTestId('locale-select')).toBeVisible();
	await page.evaluate(() => {
		Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
	});
};

/** Opens the athlete page with the squad code in the link and joins under `name`. */
export const joinSquad = async (page: Page, { name }: { name: string }) => {
	await page.goto(`/athlete?code=${SQUAD_CODE}`);
	await page.fill('#join-name', name);
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
};

/** Creates a squad from the coach page, as a coach with no account. */
export const createSquad = async (page: Page) => {
	await page.goto('/coach');
	await page.fill('#squad-name', 'Velocisti U20');
	await page.getByTestId('create-submit').click();
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);
};

/** Publishes the coach's form and gives back the call, with the config it sent. */
export const publishConfig = async ({ page, state }: { page: Page; state: MockState }) => {
	await page.getByRole('button', { name: 'Pubblica alla squadra' }).click();
	await expect(page.getByRole('status')).toContainText('Parametri pubblicati');
	const publish = state.calls.find((c) => c.fn === 'update_squad_config');

	return { publish, config: publish?.body.p_config as Record<string, unknown> };
};

/** Joins with `config` over the mock's, starts a block and waits for the first trial's answers. */
export const startBlock = async (
	page: Page,
	{ config }: { config: Partial<typeof defaultConfig> }
) => {
	const state = await mockSupabase(page);
	state.config = {
		...state.config,
		block_duration_s: 60,
		game_duration_s: 20,
		time_pressure: false,
		...config
	};

	await joinSquad(page, { name: 'Marco' });
	await page.getByTestId('start-block').click();
	// The intro card between games comes first: wait for the answers of the first trial.
	await expect(page.locator('[data-answer]').first()).toBeVisible({ timeout: 10_000 });
};

/** Signs in on the account page with the mock's address and code. */
export const signIn = async (page: Page) => {
	await page.goto('/account');
	await page.fill('#account-email', TEST_EMAIL);
	await page.getByRole('button', { name: 'Mandami il codice' }).click();
	await page.fill('#account-code', TEST_CODE);
	await page.getByRole('button', { name: 'Entra' }).click();
	await expect(page.getByTestId('account-email')).toHaveText(TEST_EMAIL);
};
