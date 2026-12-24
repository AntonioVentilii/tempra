import { expect } from '@playwright/test';
import { test } from './look';
import {
	COACH_KEY,
	createSquad,
	mockSupabase,
	publishConfig,
	signIn,
	SQUAD_CODE
} from './supabase-mock';

test('coach creates a squad, publishes parameters and sees the roster fill', async ({
	page,
	look
}) => {
	const state = await mockSupabase(page);

	await createSquad(page);
	await expect(page.getByTestId('roster')).toContainText('Nessun atleta ancora');

	// Spogliatoio keeps the level and the lengths under "Altro", behind its three presets.
	if (look === 'spogliatoio') {
		await page.getByRole('button', { name: 'Altro' }).click();
	}
	await page.fill('#c-diff', '5');
	await page.selectOption('#c-block', '120');
	await page.getByLabel('Distrattori visivi', { exact: true }).check();
	await page.fill('#c-msg', 'Oggi si soffre');
	const { publish, config } = await publishConfig({ page, state });
	expect(publish?.body.p_coach_key).toBe(COACH_KEY);
	expect(config.difficulty).toBe(5);
	expect(config.block_duration_s).toBe(120);
	expect(config.distractors).toBe(true);
	expect(config.message).toBe('Oggi si soffre');

	// A result lands on the server: the next poll or refresh shows the athlete.
	state.results.unshift({
		id: 'r-giulia',
		code: SQUAD_CODE,
		athlete: 'Giulia',
		game: 'block',
		difficulty: 5,
		score: 140,
		accuracy: 0.85,
		mean_rt_ms: 610,
		trials: 26,
		duration_ms: 120000,
		params: { index: 82 },
		created_at: new Date().toISOString()
	});
	await page.getByRole('button', { name: 'Aggiorna' }).click();
	await expect(page.getByTestId('roster')).toContainText('Giulia');
	await expect(page.getByTestId('roster')).toContainText('1 blocchi');

	await page
		.getByTestId('roster')
		.getByRole('button', { name: /Giulia/ })
		.click();
	await expect(page.getByTestId('athlete-history')).toContainText('Storico di Giulia');
	await expect(page.getByTestId('athlete-history').getByTestId('result')).toHaveCount(1);

	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByTestId('athlete-delete').click();
	await expect(page.getByRole('status')).toContainText('Risultati di Giulia cancellati');
	const erase = state.calls.find((c) => c.fn === 'delete_athlete_results');
	expect(erase?.body).toMatchObject({ p_coach_key: COACH_KEY, p_athlete: 'Giulia' });
	await expect(page.getByTestId('athlete-history')).toBeHidden();
	await expect(page.getByTestId('roster')).not.toContainText('Giulia');
});

const giuliaResult = () => ({
	id: 'r-giulia',
	code: SQUAD_CODE,
	athlete: 'Giulia',
	game: 'block',
	difficulty: 3,
	score: 140,
	accuracy: 0.85,
	mean_rt_ms: 610,
	trials: 26,
	duration_ms: 90000,
	params: { index: 82 },
	created_at: new Date().toISOString()
});

test('a load already in flight cannot bring deleted results back', async ({ page }) => {
	const state = await mockSupabase(page);
	state.results.unshift(giuliaResult());
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);
	await page
		.getByTestId('roster')
		.getByRole('button', { name: /Giulia/ })
		.click();

	let release = () => {};
	state.holdListResults = new Promise((resolve) => (release = resolve));
	await page.getByRole('button', { name: 'Aggiorna' }).click();
	await expect.poll(() => state.calls.filter((c) => c.fn === 'list_results').length).toBe(2);

	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByTestId('athlete-delete').click();
	await expect(page.getByRole('status')).toContainText('Risultati di Giulia cancellati');
	await expect(page.getByTestId('roster')).not.toContainText('Giulia');

	const stale = page.waitForResponse(/list_results/);
	release();
	await stale;
	await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
	await expect(page.getByTestId('roster')).not.toContainText('Giulia');
});

test('coach deletes the squad and every result', async ({ page }) => {
	const state = await mockSupabase(page);
	state.results.unshift(giuliaResult());
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);
	await expect(page.getByTestId('roster')).toContainText('Giulia');

	page.once('dialog', (dialog) => void dialog.dismiss());
	await page.getByTestId('squad-delete').click();
	expect(state.calls.some((c) => c.fn === 'delete_squad')).toBe(false);

	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByTestId('squad-delete').click();
	await expect(page.getByTestId('create-squad')).toBeVisible();
	expect(state.calls.find((c) => c.fn === 'delete_squad')?.body.p_coach_key).toBe(COACH_KEY);
	expect(state.results).toEqual([]);

	await page.goto(`/athlete?code=${SQUAD_CODE}`);
	await page.fill('#join-name', 'Giulia');
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('join-error')).toContainText('Codice non trovato');
});

test('an info note stays on screen, even from the right edge', async ({ page }) => {
	await mockSupabase(page);
	// Wide enough for the squad card to keep the live badge in its right column.
	await page.setViewportSize({ width: 600, height: 800 });
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);
	await page.getByRole('button', { name: 'Dettagli: Live' }).click();
	const box = await page.getByRole('note').boundingBox();
	const viewport = await page.evaluate(() => document.documentElement.clientWidth);
	expect(box?.x).toBeGreaterThanOrEqual(0);
	expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport);
});

test('a coach link that could not be read opens the squad by itself', async ({ page }) => {
	await mockSupabase(page);
	await page.route('**/rest/v1/rpc/get_squad', (route) => route.abort());
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);
	await expect(page.getByRole('status')).toContainText('Non riesco a raggiungere');
	expect(new URL(page.url()).search).toBe('');

	await page.unroute('**/rest/v1/rpc/get_squad');
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE, { timeout: 15_000 });
});

test('a coach link read late never takes the place of the squad opened meanwhile', async ({
	page
}) => {
	await mockSupabase(page);
	let release = () => {};
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/rest/v1/rpc/get_squad', async (route) => {
		await held;
		await route.fallback();
	});
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);
	await expect(page.getByTestId('create-squad')).toBeVisible();

	// Another page and back: the read belongs to a page that is gone.
	await page.getByRole('link', { name: 'Atleta' }).first().click();
	await expect(page.locator('#join-code')).toBeVisible();
	await page.getByRole('link', { name: 'Coach' }).first().click();
	await page.fill('#squad-name', 'Appena creata');
	await page.getByTestId('create-submit').click();
	await expect(page.getByTestId('squad-code')).toBeVisible();

	const late = page.waitForResponse(/get_squad/);
	release();
	await late;
	await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
	const kept = await page.evaluate(() => localStorage.getItem('tempra.coach'));
	expect(kept).toContain('Appena creata');
});

test('coach link restores the session on a new device', async ({ page }) => {
	await mockSupabase(page);
	await page.goto(`/coach?code=${SQUAD_CODE.toLowerCase()}&key=${COACH_KEY}`);
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);
	expect(new URL(page.url()).search).toBe('');
	await page.getByTestId('coach-leave').click();
	await expect(page.getByTestId('create-squad')).toBeVisible();
});

test('a signed-in coach owns the squad they create and finds it in their squads', async ({
	page
}) => {
	const state = await mockSupabase(page);
	await signIn(page);
	await page.goto('/coach');
	await expect(page.getByTestId('my-squads')).toContainText('nessun link da conservare');

	await createSquad(page);
	expect(state.calls.some((c) => c.fn === 'create_squad')).toBe(false);
	await expect(page.getByRole('button', { name: 'Copia link coach' })).toHaveCount(0);

	// The account opens the squad: the coach calls carry no key.
	const { publish } = await publishConfig({ page, state });
	expect(publish?.body.p_coach_key).toBeNull();

	await page.getByTestId('coach-leave').click();
	await page
		.getByTestId('my-squads')
		.getByRole('button', { name: /Velocisti U20/ })
		.click();
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);

	// Signed out, the device lets the squad go: only the account opens it.
	await page.goto('/account');
	await page.getByRole('button', { name: 'Esci' }).click();
	await expect(page.locator('#account-email')).toBeVisible();
	await page.goto('/coach');
	await expect(page.getByTestId('create-squad')).toBeVisible();
	await expect(page.getByTestId('my-squads')).toBeHidden();
});

test('a result signal makes the coach read results again at once', async ({ page }) => {
	const state = await mockSupabase(page);
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);
	await expect(page.getByTestId('roster')).toContainText('Nessun atleta ancora');
	await expect.poll(() => state.joined).toContain(`realtime:squad:${SQUAD_CODE}`);

	// The signal is empty: the row reaches the panel through list_results, well before the 10 s poll.
	state.results.unshift(giuliaResult());
	state.signal('result');

	await expect(page.getByTestId('roster')).toContainText('Giulia', { timeout: 5_000 });
});
