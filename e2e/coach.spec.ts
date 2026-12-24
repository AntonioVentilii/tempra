import { expect, type Page } from '@playwright/test';
import { test } from './look';
import {
	COACH_KEY,
	createSquad,
	mockSupabase,
	publishConfig,
	signIn,
	SQUAD_CODE,
	SQUAD_NAME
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

const openGiulia = async (page: Page) => {
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);
	await page
		.getByTestId('roster')
		.getByRole('button', { name: /Giulia/ })
		.click();
};

const deleteGiulia = async (page: Page) => {
	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByTestId('athlete-delete').click();
	await expect(page.getByRole('status')).toContainText('Risultati di Giulia cancellati');
};

test('a load already in flight cannot bring deleted results back', async ({ page }) => {
	const state = await mockSupabase(page);
	state.results.unshift(giuliaResult());
	await openGiulia(page);

	let release = () => {};
	state.holdListResults = new Promise((resolve) => (release = resolve));
	const asked = state.calls.length;
	await page.getByRole('button', { name: 'Aggiorna' }).click();
	await expect.poll(() => state.calls.slice(asked).some((c) => c.fn === 'list_results')).toBe(true);
	// Only that load is held: the one after the delete answers at once, so the stale one comes last.
	state.holdListResults = undefined;

	await deleteGiulia(page);
	await expect(page.getByTestId('roster')).not.toContainText('Giulia');

	const stale = page.waitForResponse(/list_results/);
	release();
	await stale;
	await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
	// Read once: waiting would let the next poll hide a wrong answer.
	expect(await page.getByTestId('roster').innerText()).not.toContain('Giulia');
});

test('the coach deletes the results sent without an account, never the person’s', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.results.unshift(giuliaResult(), {
		...giuliaResult(),
		id: 'r-account',
		user_id: 'user-3',
		params: { index: 91 }
	});
	// She is in the squad with her account, so the squad is one its coach owns.
	state.people.members = [
		{
			user_id: 'user-3',
			name: 'Giulia',
			role: 'athlete',
			owner: false,
			since: '2026-12-01T10:00:00Z'
		}
	];
	state.mine = [{ code: SQUAD_CODE, name: SQUAD_NAME, role: 'coach' }];
	await signIn(page);
	await page.goto('/coach');
	await page.getByTestId('my-squads').getByRole('button').first().click();
	await page
		.getByTestId('roster')
		.getByRole('button', { name: /Giulia/ })
		.click();
	await deleteGiulia(page);

	// What is left is hers: still on the roster, with nothing for the coach to delete.
	await page
		.getByTestId('roster')
		.getByRole('button', { name: /Giulia/ })
		.click();
	await expect(page.getByTestId('athlete-history').getByTestId('result')).toHaveCount(1);
	await expect(page.getByTestId('athlete-delete')).toHaveCount(0);
});

test('results older than the ones read can still be deleted', async ({ page }) => {
	const state = await mockSupabase(page);
	state.results.unshift(giuliaResult());
	// The database counts every result and gives only the latest of the squad: none here is hers.
	await page.route('**/rpc/list_results', (route) => route.fulfill({ json: [] }));
	await openGiulia(page);
	await deleteGiulia(page);
	expect(state.results.some((r) => r.athlete === 'Giulia')).toBe(false);
});

test('an athlete who has not played yet has nothing to delete', async ({ page }) => {
	const state = await mockSupabase(page);
	state.present = [
		{ role: 'athlete', name: 'Giulia', status: 'idle', since: '2026-12-24T10:00:00Z' }
	];
	await openGiulia(page);
	await expect(page.getByTestId('athlete-history')).toBeVisible();
	await expect(page.getByTestId('athlete-delete')).toHaveCount(0);
});

test('the delete button waits while the results are being deleted', async ({ page }) => {
	const state = await mockSupabase(page);
	state.results.unshift(giuliaResult());
	await openGiulia(page);

	let release = () => {};
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/rest/v1/rpc/delete_athlete_results', async (route) => {
		await held;
		await route.fallback();
	});
	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByTestId('athlete-delete').click();
	await expect(page.getByTestId('athlete-delete')).toBeDisabled();

	release();
	await expect(page.getByRole('status')).toContainText('Risultati di Giulia cancellati');
	expect(state.calls.filter((c) => c.fn === 'delete_athlete_results')).toHaveLength(1);
});

test('coach deletes the squad, and people keep the results they sent signed in', async ({
	page
}) => {
	const state = await mockSupabase(page);
	const hers = { ...giuliaResult(), id: 'r-account', user_id: 'user-3' };
	state.results.unshift(giuliaResult(), hers);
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
	expect(state.results).toEqual([hers]);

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

test('the parameters wait for the squad to be read, so nobody publishes the defaults', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, difficulty: 5, message: 'Ritmo gara' };
	let release = () => {};
	state.holdListResults = new Promise((resolve) => (release = resolve));
	await page.goto(`/coach?code=${SQUAD_CODE}&key=${COACH_KEY}`);
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);
	await expect(page.getByRole('button', { name: 'Pubblica alla squadra' })).toHaveCount(0);
	// Nor does it say that the squad is empty.
	await expect(page.getByTestId('roster')).toHaveCount(0);

	release();
	await expect(page.locator('#c-msg')).toHaveValue('Ritmo gara');
});
