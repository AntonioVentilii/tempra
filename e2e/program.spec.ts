import { expect } from '@playwright/test';
import { test } from './look';
import { createSquad, joinSquad, mockSupabase, publishConfig } from './supabase-mock';

test('the coach sets a random game order and a block by rounds', async ({ page, look }) => {
	const state = await mockSupabase(page);

	await createSquad(page);
	// Spogliatoio keeps the lengths under "Altro", behind its three presets.
	if (look === 'spogliatoio') {
		await page.getByRole('button', { name: 'Altro' }).click();
	}
	await expect(page.locator('#c-block')).toBeVisible();
	await page.selectOption('#c-mode', 'rounds');
	// By rounds the block has no duration of its own: the rounds take its place.
	await expect(page.locator('#c-block')).toHaveCount(0);
	await page.selectOption('#c-rounds', '3');
	await page.selectOption('#c-order', 'random');
	const { config } = await publishConfig({ page, state });
	expect(config.block_mode).toBe('rounds');
	expect(config.rounds).toBe(3);
	expect(config.game_order).toBe('random');
});

test('a block by rounds plays each game its rounds in one order, then ends', async ({ page }) => {
	const crashes: Error[] = [];
	page.on('pageerror', (error) => crashes.push(error));
	const state = await mockSupabase(page);
	state.config = {
		...state.config,
		games: ['trail', 'math'],
		game_order: 'random',
		block_mode: 'rounds',
		rounds: 2,
		// Short games, from the client side: the runner trusts the config it is given.
		game_duration_s: 2,
		time_pressure: false
	};

	await joinSquad(page, { name: 'Marco' });
	await page.getByTestId('start-block').click();
	await expect(page.getByRole('heading', { name: 'Blocco completato' })).toBeVisible({
		timeout: 60_000
	});

	const submit = state.calls.find((c) => c.fn === 'submit_result');
	const games = (submit?.body.p_params as { games: string[] }).games;
	// Two rounds of the two games, shuffled once: the second round repeats the first.
	expect(games).toHaveLength(4);
	expect(games.slice(2)).toEqual(games.slice(0, 2));
	expect([...games.slice(0, 2)].sort()).toEqual(['math', 'trail']);
	// The block lasted what it really took: four games of two seconds at least.
	expect(submit?.body.p_duration_ms).toBeGreaterThanOrEqual(4 * 2000);

	// The whole summary arrives, its last part included, although a game is in it twice.
	await expect(
		page.getByText('Troppi errori: rallenta, punta alla risposta giusta.')
	).toBeVisible();
	expect(crashes).toEqual([]);
});
