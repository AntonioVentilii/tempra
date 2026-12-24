import { expect } from '@playwright/test';
import { test } from './look';
import { joinSquad, mockSupabase, signIn, SQUAD_CODE, TEST_USER_ID } from './supabase-mock';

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
	state.config = { ...state.config, block_duration_s: 60, game_duration_s: 20, games: ['trail'] };

	await page.goto('/athlete');
	await page.fill('#join-code', SQUAD_CODE.toLowerCase());
	await page.fill('#join-name', 'Marco');
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();

	// Shrink the block from the client side: the runner trusts the config it is given.
	await page.evaluate(() => {
		const raw = localStorage.getItem('tempra.squad');
		const squad = JSON.parse(raw ?? '{}');
		squad.config.block_duration_s = 12;
		squad.config.game_duration_s = 8;
		localStorage.setItem('tempra.squad', JSON.stringify(squad));
	});
	await page.reload();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
	await page.getByTestId('start-block').click();

	// Tap the Trail grid in order while it lasts.
	await expect(page.locator('[data-answer]').first()).toBeVisible({ timeout: 10_000 });
	for (let n = 1; n <= 3; n++) {
		await page
			.locator('[data-answer]', { hasText: new RegExp(`^${n}$`) })
			.click({ timeout: 3000 })
			.catch(() => undefined);
	}

	await expect(page.getByRole('heading', { name: 'Blocco completato' })).toBeVisible({
		timeout: 30_000
	});
	await expect(page.locator('[data-kpi-value]').first()).not.toHaveText('');
	expect(state.calls.some((c) => c.fn === 'submit_result' && c.body.p_athlete === 'Marco')).toBe(
		true
	);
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

test('a squad cached by another version of the app plays the games this one knows', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, games: ['simon', 'trail'], time_pressure: false };
	await joinSquad(page, { name: 'Marco' });
	// As a newer version would have cached it: the stored games are not checked.
	await page.evaluate(() => {
		const squad = JSON.parse(localStorage.getItem('tempra.squad') ?? '{}');
		squad.config.games = ['simon', 'trail'];
		localStorage.setItem('tempra.squad', JSON.stringify(squad));
	});
	// Offline, so what plays is the cache and not a fresh answer.
	await page.route('**/rest/v1/rpc/get_squad', (route) => route.abort());
	await page.reload();

	await page.getByTestId('start-block').click();
	await expect(page.locator('[data-answer]').first()).toHaveText(/^\d+$/, { timeout: 10_000 });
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
