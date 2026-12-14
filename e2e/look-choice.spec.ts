import { expect, test, type Page } from '@playwright/test';
import { joinSquad, mockSupabase, SQUAD_CODE } from './supabase-mock';

const lookOnScreen = (page: Page) => page.locator('html').getAttribute('data-look');

test('the footer picker changes the look at once and the device keeps it', async ({ page }) => {
	await mockSupabase(page);
	await page.goto('/');
	await expect.poll(() => lookOnScreen(page)).toBe('essenziale');

	await page.getByTestId('look-select').selectOption('gioco');
	await expect.poll(() => lookOnScreen(page)).toBe('gioco');

	await page.reload();
	await expect.poll(() => lookOnScreen(page)).toBe('gioco');
	await expect(page.getByTestId('look-select')).toHaveValue('gioco');
});

test("an athlete starts from the squad's look, and their own pick wins over it", async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, look: 'gioco' };

	await joinSquad(page, { name: 'Sara' });
	await expect.poll(() => lookOnScreen(page)).toBe('gioco');

	await page.getByTestId('look-select').selectOption('essenziale');
	await expect.poll(() => lookOnScreen(page)).toBe('essenziale');
});

test('a squad look this version does not know starts from the default', async ({ page }) => {
	const state = await mockSupabase(page);
	state.config = { ...state.config, look: 'neon' };

	await joinSquad(page, { name: 'Sara' });
	await expect.poll(() => lookOnScreen(page)).toBe('essenziale');
});

test("the coach's new squad look waits for the end of a running block", async ({ page }) => {
	const state = await mockSupabase(page);

	await joinSquad(page, { name: 'Marco' });
	await expect.poll(() => state.joined).toContain(`realtime:squad:${SQUAD_CODE}`);
	await page.getByTestId('start-block').click();
	await expect(page.locator('[data-answer]').first()).toBeVisible({ timeout: 10_000 });

	state.config = { ...state.config, look: 'gioco' };
	state.updated_at = new Date().toISOString();
	state.signal('config');
	await expect
		.poll(() => state.calls.filter((c) => c.fn === 'get_squad').length)
		.toBeGreaterThan(1);
	expect(await lookOnScreen(page)).toBe('essenziale');

	await page.getByRole('button', { name: 'Interrompi' }).click();
	await expect.poll(() => lookOnScreen(page)).toBe('gioco');
});

test('the coach sets the look the squad starts from', async ({ page }) => {
	const state = await mockSupabase(page);

	await page.goto('/coach');
	await page.fill('#squad-name', 'Velocisti U20');
	await page.getByTestId('create-submit').click();
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);

	await page.selectOption('#c-look', 'gioco');
	await page.getByRole('button', { name: 'Pubblica alla squadra' }).click();
	await expect(page.getByRole('status')).toContainText('Parametri pubblicati');

	const publish = state.calls.find((c) => c.fn === 'update_squad_config');
	expect((publish?.body.p_config as Record<string, unknown>).look).toBe('gioco');
	// The squad's look is for its athletes: the coach's own screen stays as it was.
	expect(await lookOnScreen(page)).toBe('essenziale');
});

test('"Ti piace così?" comes once, on the first visit, and switching from it sticks', async ({
	page
}) => {
	await mockSupabase(page, { lookOffer: true });

	await page.goto('/coach');
	await page.fill('#squad-name', 'Velocisti U20');
	await page.getByTestId('create-submit').click();

	const offer = page.getByTestId('look-offer');
	await expect(offer).toBeVisible();
	await expect(offer.getByRole('heading', { name: 'Ti piace così?' })).toBeVisible();
	await offer.locator('[data-look-option="gioco"]').click();
	await expect(offer).toBeHidden();
	await expect.poll(() => lookOnScreen(page)).toBe('gioco');

	await page.reload();
	await expect(page.getByTestId('squad-code')).toHaveText(SQUAD_CODE);
	await expect(page.getByTestId('look-offer')).toHaveCount(0);
	await expect.poll(() => lookOnScreen(page)).toBe('gioco');
});

test('keeping the look closes the offer and saves no choice', async ({ page }) => {
	await mockSupabase(page, { lookOffer: true });

	await page.goto('/coach');
	await page.fill('#squad-name', 'Velocisti U20');
	await page.getByTestId('create-submit').click();

	await page.getByTestId('look-offer-keep').click();
	await expect(page.getByTestId('look-offer')).toBeHidden();
	expect(await page.evaluate(() => localStorage.getItem('tempra.look'))).toBeNull();
	expect(await lookOnScreen(page)).toBe('essenziale');
});
