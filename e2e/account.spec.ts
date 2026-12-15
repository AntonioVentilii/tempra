import { expect, test, type Page } from '@playwright/test';
import { mockSupabase, sendToBackground, TEST_CODE, TEST_EMAIL } from './supabase-mock';

const sendCode = async (page: Page) => {
	await page.goto('/account');
	await page.fill('#account-email', TEST_EMAIL);
	await page.getByRole('button', { name: 'Mandami il codice' }).click();
	await expect(page.getByTestId('account-code-sent')).toContainText(TEST_EMAIL);
};

const enterCode = async (page: Page, code: string) => {
	await page.fill('#account-code', code);
	await page.getByRole('button', { name: 'Entra' }).click();
};

test('signs in with an e-mail code, chooses a handle and signs out', async ({ page }) => {
	const state = await mockSupabase(page);
	await sendCode(page);

	await enterCode(page, '00000000');
	await expect(page.getByTestId('account-error')).toContainText('Codice sbagliato');

	await enterCode(page, TEST_CODE);
	await expect(page.getByTestId('account-email')).toHaveText(TEST_EMAIL);

	// A handle with capitals is stored in lower case; one with a space is refused before sending.
	await page.fill('#account-handle', 'giulia r');
	await page.getByRole('button', { name: 'Salva' }).click();
	await expect(page.getByTestId('account-error')).toContainText('Il soprannome non va bene');
	expect(state.calls.some((c) => c.fn === 'save_profile')).toBe(false);

	await page.fill('#account-handle', 'Giulia_R');
	await page.fill('#account-name', 'Giulia');
	await page.getByRole('button', { name: 'Salva' }).click();
	await expect(page.getByRole('status')).toContainText('Profilo salvato');
	expect(state.profile).toEqual({ handle: 'giulia_r', display_name: 'Giulia', birth_year: null });

	// The session stays on the device: a reload is still signed in, with the profile.
	await page.reload();
	await expect(page.locator('#account-handle')).toHaveValue('giulia_r');

	await page.getByRole('button', { name: 'Esci' }).click();
	await expect(page.locator('#account-email')).toBeVisible();
});

test('deletes the account after asking, and usage statistics never carry it', async ({ page }) => {
	const state = await mockSupabase(page);
	await sendCode(page);
	await enterCode(page, TEST_CODE);
	await page.fill('#account-handle', 'giulia_r');
	await page.getByRole('button', { name: 'Salva' }).click();
	await expect(page.getByRole('status')).toContainText('Profilo salvato');

	// Signed in, the statistics still go out without the person's token.
	await sendToBackground(page);
	await expect.poll(() => state.calls.some((c) => c.fn === 'track_events')).toBe(true);
	expect(state.calls.filter((c) => c.fn === 'track_events').every((c) => !c.signedIn)).toBe(true);

	// Saying no to the browser's question deletes nothing.
	page.once('dialog', (dialog) => void dialog.dismiss());
	await page.getByTestId('account-delete').click();
	expect(state.calls.some((c) => c.fn === 'delete_my_account')).toBe(false);

	page.once('dialog', (dialog) => void dialog.accept());
	await page.getByTestId('account-delete').click();
	await expect(page.getByRole('status')).toContainText('Account eliminato');
	expect(state.accountDeleted).toBe(true);
	expect(state.profile).toBeUndefined();

	// Signed out on this device too, and a reload does not bring the session back.
	await expect(page.locator('#account-email')).toBeVisible();
	await page.reload();
	await expect(page.locator('#account-email')).toBeVisible();
});

test('a refused or cancelled provider sign-in says so and leaves the address clean', async ({
	page
}) => {
	await mockSupabase(page);
	await page.goto('/account?error=access_denied&error_description=cancelled');
	await expect(page.getByTestId('account-error')).toContainText('Apple o Google');
	await expect(page).toHaveURL(/\/account$/);
});
