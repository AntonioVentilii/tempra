import { expect, type Page, type Route } from '@playwright/test';
import { test } from './look';
import {
	expireSession,
	joinSquad,
	mockSupabase,
	signIn,
	SQUAD_CODE,
	TEST_USER_ID
} from './supabase-mock';

const queued = (athlete: string, account?: string) => ({
	code: SQUAD_CODE,
	account,
	result: {
		athlete,
		difficulty: 3,
		score: 40,
		accuracy: 0.8,
		mean_rt_ms: 600,
		duration_ms: 60_000,
		index: 70,
		games: [{ game: 'stroop', correct: 4, wrong: 1, score: 40 }]
	}
});

const seedOutbox = (page: Page, items: ReturnType<typeof queued>[]) =>
	page.addInitScript((list) => {
		localStorage.setItem('tempra.outbox', JSON.stringify(list));
	}, items);

const outbox = (page: Page): Promise<string[]> =>
	page.evaluate(() =>
		JSON.parse(localStorage.getItem('tempra.outbox') ?? '[]').map(
			(item: { result: { athlete: string } }) => item.result.athlete
		)
	);

// Shorter than any length a coach can pick, and played to its end without an answer.
const SHORT_BLOCK = { block_duration_s: 12, game_duration_s: 8, games: ['trail'] };
const playBlock = async (page: Page) => {
	await page.getByTestId('start-block').click();
	await expect(page.getByRole('heading', { name: 'Blocco completato' })).toBeVisible({
		timeout: 30_000
	});
};

test('queued results for a deleted squad are all dropped, not retried forever', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.squadDeleted = true;
	await seedOutbox(page, [queued('Giulia'), queued('Marco')]);

	await page.goto('/athlete');
	await expect.poll(() => outbox(page)).toEqual([]);
	expect(state.calls.filter((c) => c.fn === 'submit_result')).toHaveLength(2);
	expect(state.results).toHaveLength(0);
});

test('a block for a squad the coach has deleted is not said to go out later', async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, ...SHORT_BLOCK };
	await joinSquad(page, { name: 'Marco' });
	state.squadDeleted = true;
	await playBlock(page);
	await expect(page.getByRole('status')).toContainText('Codice non trovato');
	expect(await outbox(page)).toEqual([]);
});

test('queued results stay queued, in order, while the network is down', async ({ page }) => {
	const state = await mockSupabase(page);
	await page.route('**/rest/v1/rpc/submit_result', (route) => route.abort());
	await seedOutbox(page, [queued('Giulia'), queued('Marco')]);

	const failed = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/submit_result'));
	await page.goto('/athlete');
	await failed;
	expect(await outbox(page)).toEqual(['Giulia', 'Marco']);
	expect(state.results).toHaveLength(0);
});

test('a block queued while another result is in flight is not lost', async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, block_duration_s: 60, game_duration_s: 20, games: ['trail'] };

	await page.goto('/athlete');
	await page.fill('#join-code', SQUAD_CODE);
	await page.fill('#join-name', 'Marco');
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();

	// A short block, as in athlete.spec.ts, and one older result waiting to go.
	await page.evaluate((item) => {
		const squad = JSON.parse(localStorage.getItem('tempra.squad') ?? '{}');
		squad.config.block_duration_s = 12;
		squad.config.game_duration_s = 8;
		localStorage.setItem('tempra.squad', JSON.stringify(squad));
		localStorage.setItem('tempra.outbox', JSON.stringify([item]));
	}, queued('Giulia'));

	// The older result hangs in flight; the block's own send fails, so it joins the queue.
	let release = () => {};
	const held = new Promise<void>((resolve) => (release = resolve));
	let attempts = 0;
	await page.route('**/rest/v1/rpc/submit_result', async (route) => {
		attempts += 1;

		if (attempts === 1) {
			await held;
			await route.fallback();

			return;
		}

		await route.abort();
	});

	await page.reload();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
	await playBlock(page);
	await expect.poll(() => outbox(page)).toEqual(['Giulia', 'Marco']);

	release();
	await expect.poll(() => state.results.length).toBe(1);
	await expect.poll(() => outbox(page)).toEqual(['Marco']);
});

test('a queued block goes out with the account it was played with, never another', async ({
	page
}) => {
	const state = await mockSupabase(page);
	await signIn(page);
	// Giulia played signed out; Marco with an account that is not the one signed in now.
	await seedOutbox(page, [queued('Giulia'), queued('Marco', 'someone-else')]);

	await page.goto('/athlete');
	await expect.poll(() => outbox(page)).toEqual(['Marco']);
	expect(state.calls.filter((c) => c.fn === 'submit_result')).toEqual([
		expect.objectContaining({
			signedIn: false,
			body: expect.objectContaining({ p_athlete: 'Giulia' })
		})
	]);
});

test('a block played offline with a session to refresh still goes out with its account', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, ...SHORT_BLOCK };
	await signIn(page);
	await joinSquad(page, { name: 'Marco' });

	// Hours later and offline: the token has expired and nothing answers.
	await expireSession(page);
	const offline = (route: Route) => route.abort();
	await page.route('**/*.supabase.co/**', offline);
	await page.reload();
	await playBlock(page);
	await expect.poll(() => outbox(page)).toEqual(['Marco']);

	await page.unroute('**/*.supabase.co/**', offline);
	await page.reload();
	await expect.poll(() => outbox(page)).toEqual([]);
	expect(state.calls.filter((c) => c.fn === 'submit_result')).toEqual([
		expect.objectContaining({ signedIn: true })
	]);
});

test('back in signal, a waiting block goes out as soon as its person is signed in again', async ({
	page
}) => {
	const state = await mockSupabase(page);
	await page.clock.install();
	await signIn(page);
	await joinSquad(page, { name: 'Marco' });
	await seedOutbox(page, [queued('Marco', TEST_USER_ID)]);
	await expireSession(page);
	const offline = (route: Route) => route.abort();
	await page.route('**/*.supabase.co/**', offline);
	// The library gives up on the session after half a minute, which the account page shows, and for
	// a while answers nobody without asking again.
	await page.goto('/account');
	await expect(async () => {
		await page.clock.fastForward('00:10');
		await expect(page.locator('#account-email')).toBeVisible({ timeout: 500 });
	}).toPass();
	await page.getByRole('link', { name: 'Atleta' }).first().click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
	await page.unroute('**/*.supabase.co/**', offline);
	await page.evaluate(() => window.dispatchEvent(new Event('online')));

	expect(await outbox(page)).toEqual(['Marco']);
	await expect(async () => {
		await page.clock.fastForward('00:10');
		expect(await outbox(page)).toEqual([]);
	}).toPass();
	expect(state.calls.filter((c) => c.fn === 'submit_result')).toEqual([
		expect.objectContaining({ signedIn: true })
	]);
});

test('an account whose session has ended elsewhere holds no block back', async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, ...SHORT_BLOCK };
	await page.addInitScript(() => localStorage.setItem('tempra.account.holder', '"user-1"'));
	await joinSquad(page, { name: 'Marco' });
	await playBlock(page);
	await expect(page.getByRole('status')).toContainText('Inviato al coach');
	expect(state.results).toHaveLength(1);
});

test('the server answers again with no word from the browser: what waits goes out', async ({
	page
}) => {
	const state = await mockSupabase(page);
	await page.clock.install();
	await seedOutbox(page, [queued('Marco')]);
	const offline = (route: Route) => route.abort();
	await page.route('**/rpc/submit_result', offline);
	await joinSquad(page, { name: 'Marco' });
	await expect.poll(() => outbox(page)).toEqual(['Marco']);

	await page.unroute('**/rpc/submit_result', offline);
	await page.clock.fastForward('00:20');
	await expect.poll(() => outbox(page)).toEqual([]);
	expect(state.results).toHaveLength(1);
});
