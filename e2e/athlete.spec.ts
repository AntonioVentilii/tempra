import { expect, type Page } from '@playwright/test';
import { test } from './look';
import {
	joinSquad,
	mockSupabase,
	SHORT_BLOCK,
	signIn,
	SQUAD_CODE,
	TEST_USER_ID
} from './supabase-mock';

/** Holds every read of the mock's squad until the answer is called; `OTHER1` is read at once. */
const holdSquadRead = async (page: Page) => {
	let release = () => {};
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/rest/v1/rpc/get_squad', async (route) => {
		if (route.request().postDataJSON().p_code === 'OTHER1') {
			await route.fulfill({
				json: [{ code: 'OTHER1', name: 'Altra', config: {}, updated_at: '2026-12-01T10:00:00Z' }]
			});

			return;
		}

		await held;
		await route.fallback();
	});

	return release;
};

test('athlete joins with a code, sees the coach parameters and plays a block', async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, message: 'Precisione prima di tutto', block_duration_s: 60 };

	await page.goto(`/athlete?code=${SQUAD_CODE}`);
	await expect(page.locator('#join-code')).toHaveValue(SQUAD_CODE);
	await page.fill('#join-name', 'Giulia');
	await page.getByTestId('join-submit').click();

	await expect(page.getByTestId('athlete-home')).toBeVisible();
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);
	await expect(page.getByTestId('coach-message')).toContainText('Precisione prima di tutto');
	await expect(page.getByTestId('athlete-kpis').locator('[data-kpi-value]').first()).toHaveText(
		'3'
	);

	// Details stay behind the "i": open on tap, gone on the next tap anywhere.
	await page.getByRole('button', { name: 'Dettagli: Blocco' }).click();
	await expect(page.getByRole('note')).toContainText('Pressione tempo: Sì');
	await page.getByRole('note').click();
	await expect(page.getByRole('note')).toBeHidden();

	await page.getByTestId('start-block').click();
	// Interstitial then the first game (Stroop): four colour buttons.
	await expect(page.locator('[data-answer]')).toHaveCount(4, { timeout: 10_000 });
	await page.locator('[data-answer]').first().click();
	await expect(page.locator('text=/\\d+ punti/')).toBeVisible();

	await page.getByRole('button', { name: 'Interrompi' }).click();
	await expect(page.getByTestId('start-block')).toBeVisible();
	await expect(page.getByTestId('athlete-history')).toHaveCount(0);
});

test('a short block ends on its own, shows the summary and submits the result', async ({
	page
}) => {
	const state = await mockSupabase(page);
	// Shorter than any length a coach can pick: the runner takes the config it is given.
	state.config = { ...state.config, ...SHORT_BLOCK };

	await page.goto('/athlete');
	await page.fill('#join-code', SQUAD_CODE.toLowerCase());
	await page.fill('#join-name', 'Marco');
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();

	await page.getByTestId('start-block').click();

	// Tap the Trail grid in order while it lasts.
	await expect(page.locator('[data-answer]').first()).toBeVisible({ timeout: 10_000 });
	for (let n = 1; n <= 3; n++) {
		await page.locator('[data-answer]', { hasText: new RegExp(`^${n}$`) }).click();
	}

	await expect(page.getByRole('heading', { name: 'Blocco completato' })).toBeVisible({
		timeout: 30_000
	});
	await expect(page.locator('[data-kpi-value]').first()).not.toHaveText('');
	// Three right answers and none wrong, ten points each.
	await expect
		.poll(() => state.calls.find((c) => c.fn === 'submit_result')?.body)
		.toMatchObject({ p_athlete: 'Marco', p_trials: 3, p_score: 30, p_accuracy: 1 });
	// The coach hears about it, but nothing about Marco travels on the squad topic.
	await expect
		.poll(() => state.sent.filter((s) => s.event === 'result'))
		.toEqual([{ topic: `realtime:squad:${SQUAD_CODE}`, event: 'result', payload: {} }]);

	await page.getByRole('button', { name: 'Pronto per il prossimo' }).click();
	await expect(page.getByTestId('athlete-history')).toBeVisible();
});

test('unknown code is rejected with a readable error', async ({ page }) => {
	await mockSupabase(page);
	await page.goto('/athlete');
	await page.fill('#join-code', 'NOPE12');
	await page.fill('#join-name', 'Giulia');
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('join-error')).toContainText('Codice non trovato');
});

test('the coach publishes and the athlete reads it again at once, on the squad signal', async ({
	page
}) => {
	const state = await mockSupabase(page);

	await page.goto(`/athlete?code=${SQUAD_CODE}`);
	await page.fill('#join-name', 'Giulia');
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
	await expect.poll(() => state.joined).toContain(`realtime:squad:${SQUAD_CODE}`);

	// The signal carries no config: the athlete takes it from get_squad, well before the 20 s poll.
	state.config = { ...state.config, message: 'Ritmo alto oggi' };
	state.updated_at = new Date().toISOString();
	state.signal('config');

	await expect(page.getByTestId('coach-message')).toContainText('Ritmo alto oggi', {
		timeout: 5_000
	});
	await expect(page.getByText('Parametri aggiornati dal coach')).toBeVisible();
	// Still the one channel joined at first: the athlete never leaves the coach's live roster.
	expect(state.joined).toHaveLength(1);
});

test('the squad hears the game again after the channel comes back mid-block', async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, games: ['stroop'] };
	await joinSquad(page, { name: 'Marco' });
	await page.getByTestId('start-block').click();
	await expect.poll(() => state.tracked.at(-1)).toMatchObject({ status: 'block', game: 'stroop' });

	const joins = state.joined.length;
	const said = state.tracked.length;
	await state.dropSockets();
	await expect.poll(() => state.joined.length, { timeout: 15_000 }).toBeGreaterThan(joins);
	await expect.poll(() => state.tracked.length).toBeGreaterThan(said);
	expect(state.tracked.at(-1)).toMatchObject({ status: 'block', game: 'stroop' });
});

test('signed in, the athlete’s blocks carry the account and their progress comes from it', async ({
	page,
	look
}) => {
	const state = await mockSupabase(page);
	// Today on this machine's calendar, as YYYY-MM-DD (Swedish dates are written that way).
	const today = new Date().toLocaleDateString('sv-SE');
	state.progress = { xp: 2600, blocks: 30, best: 80, day: today, streak: 6 };
	await page.addInitScript(
		(item) => localStorage.setItem('tempra.outbox', JSON.stringify([item])),
		{
			code: SQUAD_CODE,
			account: TEST_USER_ID,
			result: {
				at: new Date().toISOString(),
				athlete: 'Giulia',
				difficulty: 3,
				score: 40,
				accuracy: 0.8,
				mean_rt_ms: 600,
				duration_ms: 60_000,
				index: 70,
				games: [{ game: 'stroop', correct: 4, wrong: 1, rts_ms: [], score: 40 }]
			}
		}
	);

	await signIn(page);
	// Offline at first: the queued block waits while the progress is read.
	await page.route('**/rest/v1/rpc/submit_result', (route) => route.abort());
	await joinSquad(page, { name: 'Giulia' });

	// Gioco draws the person's level, XP and streak, not the device's single block.
	if (look === 'gioco') {
		await expect(page.getByText('Livello 6')).toBeAttached();
		await expect(page.getByText('100 / 500 XP')).toBeVisible();
		await expect(page.getByText('Giorno 6 di fila')).toBeVisible();
	}

	// Back online, the block goes out with the account and the day it was played on.
	await page.unroute('**/rest/v1/rpc/submit_result');
	await page.evaluate(() => window.dispatchEvent(new Event('online')));
	await expect
		.poll(() => state.calls.find((c) => c.fn === 'submit_result' && c.signedIn))
		.toMatchObject({ body: { p_params: { day: today } } });

	// Saved, the person's progress is read again and counts it.
	if (look === 'gioco') {
		await expect(page.getByText('140 / 500 XP')).toBeVisible();
	}
});

test('a change that keeps the date of the program still reaches the athlete', async ({ page }) => {
	const state = await mockSupabase(page);
	await joinSquad(page, { name: 'Giulia' });
	const level = page.getByTestId('athlete-kpis').locator('[data-kpi-value]').first();
	await expect(level).toHaveText('3');

	// As when the person signs in: their own program, older than the squad's last publish.
	state.config = { ...state.config, difficulty: 5 };
	await page.reload();
	await expect(level).toHaveText('5');
});

/** Waits long enough for an answer that has just landed to do its harm. */
const settled = (page: Page) =>
	page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));

test('a read in flight cannot bring back a squad the athlete has left', async ({ page }) => {
	const state = await mockSupabase(page);
	await joinSquad(page, { name: 'Giulia' });
	await expect.poll(() => state.joined).toContain(`realtime:squad:${SQUAD_CODE}`);

	const letGo = await holdSquadRead(page);
	const asked = page.waitForRequest(/get_squad/);
	state.signal('config');
	await asked;
	await page.getByTestId('leave-squad').click();
	await expect(page.locator('#join-code')).toBeVisible();

	const late = page.waitForResponse(/get_squad/);
	letGo();
	await late;
	await settled(page);
	await expect(page.locator('#join-code')).toBeVisible();
});

test('a read in flight cannot undo a move to another squad from another page', async ({ page }) => {
	const state = await mockSupabase(page);
	state.profile = { handle: 'giulia_r', display_name: 'Giulia', birth_year: null };
	state.people.invites.athlete = 'tok-athlete';
	await signIn(page);
	await expect(page.locator('#account-handle')).toHaveValue('giulia_r');
	await joinSquad(page, { name: 'Giulia' });
	await expect.poll(() => state.joined).toContain(`realtime:squad:${SQUAD_CODE}`);

	const letGo = await holdSquadRead(page);
	const asked = page.waitForRequest(/get_squad/);
	state.config = { ...state.config, message: 'Oggi si soffre' };
	state.signal('config');
	await asked;

	// Only the squad the device is in has its read held: the other one answers at once.
	await page.route('**/rest/v1/rpc/join_squad', (route) =>
		route.fulfill({ json: [{ status: 'member', code: 'OTHER1', name: 'Altra', role: 'athlete' }] })
	);
	await page.evaluate(() => {
		const link = document.createElement('a');
		link.href = '/join?invite=tok-athlete';
		document.body.append(link);
		link.click();
	});
	await page.getByTestId('invite-join-fresh').click();
	const squadOnDevice = () => page.evaluate(() => localStorage.getItem('tempra.squad'));
	await expect.poll(squadOnDevice).toContain('OTHER1');

	const late = page.waitForResponse(/get_squad/);
	letGo();
	await late;
	await settled(page);
	expect(await squadOnDevice()).toContain('OTHER1');
});
