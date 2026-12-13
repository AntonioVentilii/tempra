import { expect, test, type Page } from '@playwright/test';
import { mockSupabase, SQUAD_CODE } from './supabase-mock';

// The queue is sent every 30 s, when the app goes to the background and when the network
// comes back; going to the background is the one a spec can trigger at once.
const sendToBackground = (page: Page) =>
	page.evaluate(() => {
		Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
	});

test('events go out in one batch with their context, and never a name', async ({ page }) => {
	const state = await mockSupabase(page);
	await page.goto(`/athlete?code=${SQUAD_CODE}`);
	await page.fill('#join-name', 'Giulia');
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
	await page.getByTestId('locale-select').selectOption('en');
	await sendToBackground(page);

	await expect
		.poll(() => state.events.map((event) => event.name))
		.toEqual(['app_opened', 'squad_joined', 'locale_changed']);
	// The opening goes out at once; what follows waits and leaves as one batch.
	const batches = state.calls.filter((call) => call.fn === 'track_events');
	expect(batches.map((call) => (call.body.p_events as unknown[]).length)).toEqual([1, 2]);

	const [opened, joined, changed] = state.events;
	expect(opened).toMatchObject({ role: 'visitor', squad_code: null, props: { entry: 'athlete' } });
	expect(joined).toMatchObject({
		role: 'athlete',
		squad_code: SQUAD_CODE,
		look: 'base',
		locale: 'it',
		platform: 'web',
		props: {}
	});
	expect(changed.props).toEqual({ from: 'it', to: 'en' });
	expect(new Set(state.events.map((event) => event.install_id)).size).toBe(1);
	expect(JSON.stringify(state.events)).not.toContain('Giulia');
	expect(JSON.stringify(state.events)).not.toContain('Test squad');

	// Sent means gone from the device queue.
	const queued = await page.evaluate(() => localStorage.getItem('tempra.analytics.queue'));
	expect(JSON.parse(queued ?? '[]')).toEqual([]);
});

test('a language share link counts as its own way in', async ({ page }) => {
	const state = await mockSupabase(page);
	await page.goto('/pt-br');
	await expect(page).toHaveURL(/\/$/);
	await sendToBackground(page);

	await expect.poll(() => state.events[0]?.props).toEqual({ entry: 'share' });
});

test('an aborted block reports the game that was on', async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, games: ['trail'] };
	await page.goto(`/athlete?code=${SQUAD_CODE}`);
	await page.fill('#join-name', 'Marco');
	await page.getByTestId('join-submit').click();
	await page.getByTestId('start-block').click();
	await expect(page.locator('.grid .btn').first()).toBeVisible({ timeout: 10_000 });
	await page.getByRole('button', { name: 'Interrompi' }).click();
	// The runner ends the block on its next tick: wait for the home before sending.
	await expect(page.getByTestId('start-block')).toBeVisible();
	await sendToBackground(page);

	await expect
		.poll(() => state.events.find((event) => event.name === 'block_aborted')?.props)
		.toMatchObject({ game: 'trail' });
});

test('erasing the device from the privacy page deletes its statistics too', async ({ page }) => {
	const state = await mockSupabase(page);
	await page.goto('/privacy');
	await sendToBackground(page);
	await expect.poll(() => state.events.length).toBe(1);
	const installId = state.events[0].install_id;

	await page.locator('summary', { hasText: 'Statistiche d’uso' }).click();
	await expect(page.getByTestId('privacy')).toContainText('13 mesi');

	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByTestId('erase-device').click();
	await expect(page.getByRole('status')).toContainText('Dati cancellati');
	expect(state.events).toEqual([]);
	expect(
		state.calls.filter((call) => call.fn === 'forget_analytics').map((call) => call.body)
	).toEqual([{ p_install_id: installId }]);
	const left = await page.evaluate(() =>
		Object.keys(localStorage).filter((k) => k.startsWith('tempra.'))
	);
	// Nothing of this device is left, the statistics' install id and queue included.
	expect(left).toEqual([]);
});
