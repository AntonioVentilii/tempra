import { expect, type Page } from '@playwright/test';
import { test } from './look';
import {
	COACH_KEY,
	createSquad,
	mockSupabase,
	publishConfig,
	signIn,
	SQUAD_CODE,
	SQUAD_NAME,
	type MockState
} from './supabase-mock';

const request = { user_id: 'user-2', name: 'Bea', since: '2026-12-15T10:00:00Z' };
const member = {
	...request,
	user_id: 'user-3',
	name: 'Carla',
	role: 'athlete' as const,
	owner: false
};

// A coach signed in opens the squad they belong to from their squads.
const openOwnSquad = async (page: Page, state: MockState) => {
	await signIn(page);
	state.mine = [{ code: SQUAD_CODE, name: SQUAD_NAME, role: 'coach' }];
	await page.goto('/coach');
	await page
		.getByTestId('my-squads')
		.getByRole('button', { name: new RegExp(SQUAD_NAME) })
		.click();
};

test('the coach makes, copies and revokes the athletes link, with its QR code', async ({
	page
}) => {
	const state = await mockSupabase(page);
	await signIn(page);
	await createSquad(page);

	const invites = page.getByTestId('squad-invites');
	await expect(page.getByTestId('members-seats')).toHaveText(
		'0 di 30 posti atleta del titolare, in tutte le sue squadre'
	);
	await invites.getByTestId('invite-create-athlete').click();
	await expect(invites.getByTestId('qr-code')).toBeVisible();
	expect(state.calls.find((c) => c.fn === 'create_squad_invite')?.body).toMatchObject({
		p_code: SQUAD_CODE,
		p_coach_key: null,
		p_role: 'athlete'
	});

	await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
	await invites.getByTestId('invite-copy-athlete').click();
	await expect(page.getByRole('status')).toContainText('Link copiato');

	await invites.getByTestId('invite-revoke-athlete').click();
	await expect(invites.getByTestId('qr-code')).toHaveCount(0);
	await expect(invites.getByTestId('invite-create-athlete')).toBeVisible();

	// The owner also invites coaches and deletes the squad.
	await expect(invites.getByTestId('invite-create-coach')).toBeVisible();
	await expect(page.getByTestId('squad-delete')).toBeVisible();
});

test('a squad without owner has no athletes link, only the coach link of its key', async ({
	page
}) => {
	await mockSupabase(page);
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);

	const invites = page.getByTestId('squad-invites');
	await expect(invites.getByTestId('invite-create-coach')).toBeVisible();
	await expect(invites.getByTestId('invite-create-athlete')).toHaveCount(0);
	await expect(invites.getByTestId('qr-code')).toHaveCount(0);
});

test('an athlete opens the link, signs in, chooses a name and is in', async ({ page }) => {
	const state = await mockSupabase(page);
	state.people.invites.athlete = 'tok-athlete';

	await page.goto('/join?invite=tok-athlete');
	await expect(page.getByTestId('invite')).toContainText(`allenarti con ${SQUAD_NAME}`);
	await page.getByTestId('invite-account').click();

	// The account page takes the sign-in and the name, then sends the person back to the link.
	await signIn(page);
	await page.fill('#account-handle', 'giulia_r');
	await page.getByRole('button', { name: 'Salva' }).click();
	await expect(page).toHaveURL(/\/join\?invite=tok-athlete$/);

	// Straight into the squad, under the name the coaches see, after answering about earlier results.
	await expect(page.getByTestId('invite')).toContainText('Olga ti invita');
	await expect(page.getByTestId('invite-switch')).toHaveCount(0);
	await page.getByTestId('invite-join-fresh').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);
	expect(await page.evaluate(() => localStorage.getItem('tempra.athlete.name'))).toBe('"giulia_r"');
	expect(state.people.members.map((one) => one.role)).toEqual(['athlete']);
	expect(state.calls.find((c) => c.fn === 'join_squad')?.body).toMatchObject({
		p_token: 'tok-athlete',
		p_shares_history: false,
		p_shown: 'invite.history@1'
	});
});

test('an athlete who trains with another coach is told that joining ends it', async ({ page }) => {
	const state = await mockSupabase(page);
	state.people.invites.athlete = 'tok-athlete';
	state.invite = { coach: 'Olga', switches: true, current_coach: 'Marco' };
	await signIn(page);
	await page.fill('#account-handle', 'giulia_r');
	await page.getByRole('button', { name: 'Salva' }).click();

	await page.goto('/join?invite=tok-athlete');
	await expect(page.getByTestId('invite-switch')).toContainText('Ora ti alleni con Marco');
	await page.getByTestId('invite-join-share').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
	expect(state.calls.find((c) => c.fn === 'join_squad')?.body.p_shares_history).toBe(true);
});

test('an athlete waits when the coach has no seat left', async ({ page }) => {
	const state = await mockSupabase(page);
	state.people = { ...state.people, seats: 0, invites: { athlete: 'tok-athlete' } };
	await signIn(page);
	await page.fill('#account-handle', 'giulia_r');
	await page.getByRole('button', { name: 'Salva' }).click();

	await page.goto('/join?invite=tok-athlete');
	await page.getByTestId('invite-join-share').click();
	await expect(page.getByTestId('invite-waiting')).toBeVisible();
	expect(state.people.requests).toHaveLength(1);

	// The profile says what they wait for, and they can stop waiting.
	await page.goto('/account');
	await expect(page.getByTestId('my-coach-waiting')).toBeVisible();
	await page.getByTestId('my-coach-stop').click();
	await expect(page.getByRole('status')).toContainText('Non aspetti più Olga');
	await expect(page.getByTestId('my-coach')).toHaveCount(0);
});

test('a link that no longer works says so', async ({ page }) => {
	await mockSupabase(page);
	await page.goto('/join?invite=revoked');
	await expect(page.getByTestId('invite-gone')).toBeVisible();
});

test('a link that cannot be read says so, never that it is gone or that a name is missing', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.people.invites.athlete = 'tok-athlete';
	await page.route('**/rest/v1/rpc/invite_squad', (route) => route.abort());
	await page.goto('/join?invite=tok-athlete');
	await expect(page.getByTestId('invite-error')).toBeVisible();
	await expect(page.getByTestId('invite-gone')).toHaveCount(0);

	await page.unroute('**/rest/v1/rpc/invite_squad');
	await signIn(page);
	await page.route('**/rest/v1/rpc/my_profile', (route) => route.abort());
	await page.goto('/join?invite=tok-athlete');
	await expect(page.getByTestId('invite-error')).toBeVisible();
	await expect(page.getByTestId('invite-account')).toHaveCount(0);

	// Read again by itself, it goes on as soon as the server answers.
	await page.unroute('**/rest/v1/rpc/my_profile');
	await expect(page.getByTestId('invite-account')).toBeVisible({ timeout: 10_000 });
	await expect(page.getByTestId('invite-error')).toHaveCount(0);
});

test('the coach lets a request in and removes an athlete', async ({ page }) => {
	const state = await mockSupabase(page);
	state.people = { ...state.people, seats: 2, members: [member], requests: [request] };
	await openOwnSquad(page, state);

	const people = page.getByTestId('squad-members');
	await expect(page.getByTestId('members-seats')).toHaveText(
		'1 di 2 posti atleta del titolare, in tutte le sue squadre'
	);
	await people.getByTestId('request-accept').click();
	await expect(page.getByTestId('members-seats')).toHaveText(
		'2 di 2 posti atleta del titolare, in tutte le sue squadre'
	);
	await expect(page.getByTestId('join-requests')).toHaveCount(0);

	page.once('dialog', (dialog) => void dialog.accept());
	await people
		.getByTestId('members')
		.getByRole('listitem')
		.filter({ hasText: 'Carla' })
		.getByTestId('member-remove')
		.click();
	await expect(page.getByRole('status')).toContainText('Carla non è più nella squadra');
	await expect(page.getByTestId('members-seats')).toHaveText(
		'1 di 2 posti atleta del titolare, in tutte le sue squadre'
	);
	expect(state.calls.find((c) => c.fn === 'remove_squad_member')?.body).toMatchObject({
		p_user: 'user-3'
	});
});

test('the seats count the athletes of the owner in their other squads', async ({ page }) => {
	const state = await mockSupabase(page);
	state.people = {
		...state.people,
		seats: 2,
		members: [member],
		requests: [request],
		elsewhere: 1
	};
	await openOwnSquad(page, state);

	await expect(page.getByTestId('members-seats')).toHaveText(
		'2 di 2 posti atleta del titolare, in tutte le sue squadre'
	);
	await expect(page.getByTestId('squad-members')).toContainText('Posti finiti');
});

test('the coach sees who left or moved to another coach', async ({ page }) => {
	const state = await mockSupabase(page);
	state.people = {
		...state.people,
		left: [{ user_id: 'user-5', name: 'Dora', since: '2026-12-18T10:00:00Z', reason: 'switched' }]
	};
	await openOwnSquad(page, state);

	await expect(page.getByTestId('left-athletes')).toContainText('Dora');
	await expect(page.getByTestId('left-athletes')).toContainText('È passato a un altro coach');
});

test('an invite taken back while it is on screen goes once answering it fails', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.myInvites = [
		{
			id: 'inv-1',
			coach: 'Rita',
			squad: 'Junior',
			since: '2026-12-20T09:00:00Z',
			switches: false,
			current_coach: null
		}
	];
	state.profile = { handle: 'giulia_r', display_name: null, birth_year: null };
	await signIn(page);
	await expect(page.getByTestId('my-invites')).toContainText('Rita ti invita');

	state.myInvites = [];
	await page.route('**/rpc/answer_invite', (route) =>
		route.fulfill({ status: 400, json: { message: 'unknown invite' } })
	);
	await page.getByTestId('my-invite-fresh').click();
	await expect(page.getByRole('status')).toContainText('non ha funzionato');
	await expect(page.getByTestId('my-invite-fresh')).toHaveCount(0);
});

test('an athlete sees their coach, answers about earlier results and leaves', async ({ page }) => {
	const state = await mockSupabase(page);
	state.coaches = [
		{
			coach: 'Olga',
			squad: SQUAD_NAME,
			since: '2026-12-01T10:00:00Z',
			shares_history: null,
			status: 'active'
		}
	];
	await signIn(page);
	await page.fill('#account-handle', 'giulia_r');
	await page.getByRole('button', { name: 'Salva' }).click();

	const coach = page.getByTestId('my-coach');
	await expect(coach).toContainText('Olga');
	await expect(coach.getByTestId('my-coach-history-yes')).toHaveAttribute('aria-pressed', 'false');
	await coach.getByTestId('my-coach-history-yes').click();
	await expect(coach.getByTestId('my-coach-history-yes')).toHaveAttribute('aria-pressed', 'true');
	expect(state.calls.find((c) => c.fn === 'share_history')?.body).toMatchObject({
		p_share: true,
		p_shown: 'account.coach.history@1'
	});

	page.once('dialog', (dialog) => void dialog.accept());
	await coach.getByTestId('my-coach-leave').click();
	await expect(page.getByRole('status')).toContainText('Non ti alleni più con Olga');
	await expect(page.getByTestId('my-coach')).toHaveCount(0);
});

test('a second coach does not invite coaches, remove them or delete the squad', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.people = {
		...state.people,
		owner: false,
		members: [
			{ ...member, name: 'Olga', role: 'coach', owner: true },
			{ ...member, user_id: 'user-4', name: 'Pia', role: 'coach' }
		]
	};
	await openOwnSquad(page, state);

	await expect(page.getByTestId('squad-members')).toContainText('Pia');
	await expect(page.getByTestId('member-remove')).toHaveCount(0);
	await expect(page.getByTestId('invite-create-coach')).toHaveCount(0);
	await expect(page.getByTestId('squad-delete')).toHaveCount(0);
});

test("a space after the squad's message does not make it the athlete's own", async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, message: 'Forza' };
	state.people = { ...state.people, members: [member] };
	await openOwnSquad(page, state);
	await page.getByTestId('members').getByTestId('member-program').click();
	const program = page.getByTestId('athlete-program');
	await program.locator('#p-msg').fill('Forza ');
	await program.getByRole('button', { name: 'Salva il programma' }).click();
	await expect(page.getByRole('status')).toContainText('Programma di Carla salvato');
	expect(state.programs['user-3']).toEqual({});
});

test("a publish while an athlete's program is open does not become the athlete's own", async ({
	page,
	look
}) => {
	const state = await mockSupabase(page);
	state.people = { ...state.people, members: [member] };
	await openOwnSquad(page, state);
	await page.getByTestId('members').getByTestId('member-program').click();
	const program = page.getByTestId('athlete-program');
	await expect(program.locator('#p-diff')).toHaveValue('3');

	// Spogliatoio keeps the level under "Altro", behind its three presets.
	if (look === 'spogliatoio') {
		await page.getByRole('button', { name: 'Altro' }).click();
	}
	await page.locator('#c-diff').fill('4');
	await publishConfig({ page, state });
	await program.locator('#p-msg').fill('Solo per te');
	await program.getByRole('button', { name: 'Salva il programma' }).click();
	await expect.poll(() => state.programs['user-3']).toEqual({ message: 'Solo per te' });
});

test('a program saved is never said to have failed, even if it cannot be read again', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.people = { ...state.people, members: [member] };
	await openOwnSquad(page, state);
	await page.getByTestId('members').getByTestId('member-program').click();
	const program = page.getByTestId('athlete-program');
	await program.locator('#p-diff').fill('5');
	await page.route('**/rest/v1/rpc/athlete_program', (route) => route.abort());
	await program.getByRole('button', { name: 'Salva il programma' }).click();
	await expect(page.getByRole('status')).toContainText('Programma di Carla salvato');
	await expect(program.getByRole('button', { name: 'Salva il programma' })).toBeEnabled();
	expect(await page.getByRole('status').innerText()).toContain('salvato');
});

test("an athlete's program that cannot be read opens once it can", async ({ page }) => {
	const state = await mockSupabase(page);
	state.people = { ...state.people, members: [member] };
	await openOwnSquad(page, state);
	await page.route('**/rest/v1/rpc/athlete_program', (route) => route.abort());
	await page.getByTestId('members').getByTestId('member-program').click();
	await expect(page.getByRole('status')).toContainText('non ha funzionato');

	await page.unroute('**/rest/v1/rpc/athlete_program');
	await expect(page.getByTestId('athlete-program')).toContainText('Programma di Carla', {
		timeout: 10_000
	});
});

test('the coach invites someone by handle into the squad and takes it back', async ({ page }) => {
	const state = await mockSupabase(page);
	state.handles = { giulia_r: 'Giulia' };
	await openOwnSquad(page, state);

	const invites = page.getByTestId('squad-invites');
	await invites.locator('#squad-handle').fill('nessuno');
	await invites.getByTestId('handle-invite-send').click();
	await expect(page.getByRole('status')).toContainText('Nessuno ha il nome utente nessuno');

	await invites.locator('#squad-handle').fill('Giulia_R');
	await invites.getByTestId('handle-invite-send').click();
	await expect(invites.getByTestId('handle-invites')).toContainText('Giulia');
	expect(
		state.calls.find((c) => c.fn === 'invite_by_handle' && c.body.p_handle === 'Giulia_R')?.body
	).toMatchObject({
		p_code: SQUAD_CODE,
		p_coach_key: null
	});

	await invites.getByTestId('handle-invite-cancel').click();
	await expect(invites.getByTestId('handle-invites')).toHaveCount(0);
});

test('a coach invites a client with no squad and sees their athletes outside squads', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.handles = { marta_p: 'Marta' };
	state.athletes.avulso = [{ user_id: 'user-9', name: 'Ugo', since: '2026-12-10T10:00:00Z' }];
	await signIn(page);
	await page.goto('/coach');

	const mine = page.getByTestId('my-athletes');
	await expect(mine.getByTestId('avulso-athletes')).toContainText('Ugo');
	await mine.locator('#avulso-handle').fill('marta_p');
	await mine.getByTestId('handle-invite-send').click();
	await expect(mine.getByTestId('handle-invites')).toContainText('Marta');
	expect(state.calls.find((c) => c.fn === 'invite_by_handle')?.body).toMatchObject({
		p_code: null,
		p_coach_key: null,
		p_handle: 'marta_p'
	});

	page.once('dialog', (dialog) => void dialog.accept());
	await mine.getByTestId('avulso-remove').click();
	await expect(page.getByRole('status')).toContainText('Non alleni più Ugo');
	await expect(mine.getByTestId('avulso-athletes')).toHaveCount(0);
});

test('an athlete accepts an invite by handle with an answer, and declines another', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.myInvites = [
		{
			id: 'inv-1',
			coach: 'Olga',
			squad: null,
			since: '2026-12-18T10:00:00Z',
			switches: true,
			current_coach: 'Marco'
		},
		{
			id: 'inv-2',
			coach: 'Piero',
			squad: 'Junior',
			since: '2026-12-17T10:00:00Z',
			switches: false,
			current_coach: null
		}
	];
	await signIn(page);
	await page.fill('#account-handle', 'giulia_r');
	await page.getByRole('button', { name: 'Salva' }).click();

	const invites = page.getByTestId('my-invites');
	await expect(invites).toContainText('Olga vuole allenarti');
	await expect(invites).toContainText('Ora ti alleni con Marco');
	await expect(invites).toContainText('Piero ti invita ad allenarti con Junior');

	await invites.getByTestId('my-invite-fresh').first().click();
	await expect(page.getByRole('status')).toContainText('Ora ti alleni con Olga');
	expect(state.calls.find((c) => c.fn === 'answer_invite')?.body).toMatchObject({
		p_invite: 'inv-1',
		p_accept: true,
		p_shares_history: false,
		p_shown: 'invite.history@1'
	});

	await invites.getByTestId('my-invite-decline').click();
	await expect(page.getByTestId('my-invites')).toHaveCount(0);
	expect(state.calls.filter((c) => c.fn === 'answer_invite').at(-1)?.body).toMatchObject({
		p_invite: 'inv-2',
		p_accept: false
	});
});

test("the coach sets one athlete's own program, keeping only what differs from the squad", async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.people = { ...state.people, members: [member] };
	await openOwnSquad(page, state);

	await page.getByTestId('members').getByTestId('member-program').click();
	const program = page.getByTestId('athlete-program');
	await expect(program).toContainText('Programma di Carla');
	const games = program.getByRole('group', { name: 'Giochi nel blocco' }).getByRole('checkbox');
	for (const game of await games.all()) {
		await game.uncheck();
	}
	await program.getByRole('button', { name: 'Salva il programma' }).click();
	await expect(page.getByRole('status')).toContainText('Seleziona almeno un gioco');
	expect(state.calls.some((c) => c.fn === 'set_athlete_program')).toBe(false);
	await games.first().check();

	await program.locator('#p-diff').fill('5');
	await program.getByRole('button', { name: 'Salva il programma' }).click();
	await expect(page.getByRole('status')).toContainText('Programma di Carla salvato');
	expect(state.calls.find((c) => c.fn === 'set_athlete_program')?.body).toMatchObject({
		p_code: SQUAD_CODE,
		p_user: 'user-3',
		p_program: { difficulty: 5 }
	});

	await program.getByTestId('athlete-program-reset').click();
	await expect.poll(() => state.programs['user-3']).toEqual({});
});
