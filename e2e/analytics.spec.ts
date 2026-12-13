import { expect, test, type Page } from '@playwright/test';
import { mockSupabase, SQUAD_CODE } from './supabase-mock';

// The queue is sent every 30 s, when the app goes to the background and when the network
// comes back; going to the background is the one a spec can trigger at once.
const sendToBackground = (page: Page) =>
	page.evaluate(() => {
		Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
	});

const rpcCalls = (state: { calls: { fn: string }[] }, fn: string) =>
	state.calls.filter((call) => call.fn === fn);

test('the consent card asks first, and nothing is queued or sent before a yes', async ({
	page
}) => {
	const state = await mockSupabase(page);
	await page.goto('/');

	const card = page.getByTestId('analytics-consent');
	await expect(card).toBeVisible();
	await expect(card).toContainText('Ci aiuti a migliorare Tempra?');
	// Yes and no weigh the same: one style, nothing picked in advance.
	const yesClass = await page.getByTestId('analytics-yes').getAttribute('class');
	await expect(page.getByTestId('analytics-no')).toHaveAttribute('class', yesClass ?? '');
	await expect(page.getByTestId('analytics-toggle')).not.toBeChecked();

	await page.getByTestId('locale-select').selectOption('en');
	await page.getByTestId('locale-select').selectOption('it');
	await sendToBackground(page);

	const queued = await page.evaluate(() => localStorage.getItem('tempra.analytics.queue'));
	expect(queued).toBeNull();
	expect(rpcCalls(state, 'track_events')).toHaveLength(0);

	// The legal pages never ask.
	await page.goto('/privacy');
	await expect(page.getByTestId('analytics-consent')).toHaveCount(0);
});

test('a no hides the card and keeps everything on the device', async ({ page }) => {
	const state = await mockSupabase(page);
	await page.goto('/');
	await page.getByTestId('analytics-no').click();
	await expect(page.getByTestId('analytics-consent')).toHaveCount(0);

	await page.getByTestId('locale-select').selectOption('en');
	await sendToBackground(page);
	await page.reload();
	await expect(page.getByTestId('analytics-consent')).toHaveCount(0);
	expect(rpcCalls(state, 'track_events')).toHaveLength(0);
});

test('after a yes, events go out in a batch with their context and no names', async ({ page }) => {
	const state = await mockSupabase(page);
	await page.goto(`/athlete?code=${SQUAD_CODE}`);
	await page.getByTestId('analytics-yes').click();
	await expect(page.getByTestId('analytics-consent')).toHaveCount(0);
	await expect(page.getByTestId('analytics-toggle')).toBeChecked();

	await page.fill('#join-name', 'Giulia');
	await page.getByTestId('join-submit').click();
	await expect(page.getByTestId('athlete-home')).toBeVisible();
	await page.getByTestId('locale-select').selectOption('en');
	await sendToBackground(page);

	await expect
		.poll(() => state.events.map((event) => event.name))
		.toEqual(['squad_joined', 'locale_changed']);
	expect(rpcCalls(state, 'track_events')).toHaveLength(1);

	const [joined, changed] = state.events;
	expect(joined).toMatchObject({
		role: 'athlete',
		squad_code: SQUAD_CODE,
		look: 'base',
		locale: 'it',
		platform: 'web',
		props: {}
	});
	expect(changed.props).toEqual({ from: 'it', to: 'en' });
	expect(changed.install_id).toBe(joined.install_id);
	expect(JSON.stringify(state.events)).not.toContain('Giulia');
	expect(JSON.stringify(state.events)).not.toContain('Test squad');

	// Sent means gone from the device queue.
	const queued = await page.evaluate(() => localStorage.getItem('tempra.analytics.queue'));
	expect(JSON.parse(queued ?? '[]')).toEqual([]);
});

test('switching statistics off deletes what this device sent', async ({ page }) => {
	const state = await mockSupabase(page);
	await page.goto('/');
	await page.getByTestId('analytics-yes').click();
	await page.getByTestId('locale-select').selectOption('en');
	await sendToBackground(page);
	await expect.poll(() => state.events.length).toBe(1);
	const installId = state.events[0].install_id;

	await page.getByTestId('analytics-toggle').uncheck();
	await expect.poll(() => state.events.length).toBe(0);
	expect(rpcCalls(state, 'forget_analytics').map((call) => call.body)).toEqual([
		{ p_install_id: installId }
	]);
	const left = await page.evaluate(() => localStorage.getItem('tempra.analytics.install'));
	expect(left).toBeNull();

	// Off stays off, and the card does not ask again.
	await page.reload();
	await expect(page.getByTestId('analytics-toggle')).not.toBeChecked();
	await expect(page.getByTestId('analytics-consent')).toHaveCount(0);
});

test('the privacy page has the switch, and erasing the device deletes its statistics', async ({
	page
}) => {
	const state = await mockSupabase(page);
	await page.goto('/');
	await page.getByTestId('analytics-yes').click();
	await page.getByTestId('locale-select').selectOption('en');
	await page.getByTestId('locale-select').selectOption('it');
	await sendToBackground(page);
	await expect.poll(() => state.events.length).toBe(2);

	await page.goto('/privacy');
	await expect(page.getByTestId('privacy-analytics-toggle')).toBeChecked();
	await page.locator('summary', { hasText: 'Statistiche d’uso' }).click();
	await expect(page.getByTestId('privacy')).toContainText('13 mesi');

	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByTestId('erase-device').click();
	await expect(page.getByRole('status')).toContainText('Dati cancellati');
	expect(state.events).toEqual([]);
	const left = await page.evaluate(() =>
		Object.keys(localStorage).filter((k) => k.startsWith('tempra.'))
	);
	expect(left).toEqual(['tempra.locale']);
});

test('an aborted block reports the game that was on', async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, games: ['trail'] };
	await page.goto(`/athlete?code=${SQUAD_CODE}`);
	await page.getByTestId('analytics-yes').click();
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
