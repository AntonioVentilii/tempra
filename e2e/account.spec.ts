import { expect, test, type Page } from '@playwright/test';
import {
	mockSupabase,
	PROVIDER_EMAIL,
	sendToBackground,
	signIn,
	TEST_CODE,
	TEST_EMAIL
} from './supabase-mock';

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

test('offers only the providers that are on, and ties and unties one in Connections', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.providers.apple = false;
	await page.goto('/account');

	// Apple is not on yet: coming soon, and its button does nothing.
	await expect(page.getByTestId('sign-in-google')).toBeEnabled();
	await expect(page.getByTestId('sign-in-apple')).toBeDisabled();
	await expect(page.getByTestId('sign-in-apple')).toContainText('Presto disponibile');

	await sendCode(page);
	await enterCode(page, TEST_CODE);
	const google = page.getByTestId('connection-google');
	await expect(google).toContainText('Non collegato');
	await expect(page.getByTestId('connection-apple')).toContainText('Presto disponibile');
	await expect(page.getByTestId('link-apple')).toHaveCount(0);

	// Tying Google goes to its page and back; the address is left clean.
	await page.getByTestId('link-google').click();
	await expect(google).toContainText(PROVIDER_EMAIL);
	await expect(page).toHaveURL(/\/account$/);
	expect(state.identities.map((one) => one.provider)).toEqual(['email', 'google']);

	await page.getByTestId('unlink-google').click();
	await expect(google).toContainText('Non collegato');
	expect(state.identities.map((one) => one.provider)).toEqual(['email']);
});

test('a provider untied is not said to have failed when only the list cannot be read', async ({
	page
}) => {
	const state = await mockSupabase(page);
	state.identities.push({
		identity_id: 'google-1',
		provider: 'google',
		identity_data: { email: PROVIDER_EMAIL }
	});
	await signIn(page);
	const google = page.getByTestId('connection-google');
	await expect(google).toContainText(PROVIDER_EMAIL);

	await page.route('**/auth/v1/user', (route) => route.abort());
	await page.getByTestId('unlink-google').click();
	await expect.poll(() => state.identities.map((one) => one.provider)).toEqual(['email']);
	await expect(page.getByTestId('unlink-google')).toBeEnabled();
	await expect(page.getByTestId('account-error')).toHaveCount(0);

	await page.unroute('**/auth/v1/user');
	await expect(google).toContainText('Non collegato', { timeout: 15_000 });
});

test('the provider buttons come on by themselves once the settings can be read', async ({
	page
}) => {
	await mockSupabase(page);
	await page.route('**/auth/v1/settings', (route) => route.abort());
	await page.goto('/account');
	const google = page.getByRole('button', { name: /Google/ });
	await expect(google).toBeDisabled();
	await page.unroute('**/auth/v1/settings');
	await expect(google).toBeEnabled({ timeout: 10_000 });
});

test('a provider is never said to be untied while the settings are unknown', async ({ page }) => {
	await mockSupabase(page);
	// The settings never answer: the e-mail code still works, the providers say nothing yet.
	await page.route('**/auth/v1/settings', () => undefined);
	await sendCode(page);
	await enterCode(page, TEST_CODE);
	await expect(page.getByTestId('connection-google')).toHaveText('Google');
	await expect(page.getByTestId('link-google')).toHaveCount(0);
});

test('a provider already tied to another account says so', async ({ page }) => {
	await mockSupabase(page);
	await page.goto('/account?error=server_error&error_code=identity_already_exists');
	await expect(page.getByTestId('account-error')).toContainText('già collegato a un altro account');
});

test('a profile that cannot be read is never drawn as an empty form', async ({ page }) => {
	const state = await mockSupabase(page);
	state.profile = { handle: 'giulia_r', display_name: 'Giulia', birth_year: null };
	await signIn(page);
	await page.route('**/rest/v1/rpc/my_profile', (route) => route.abort());
	await page.reload();
	await expect(page.getByRole('status')).toContainText('non ha funzionato');
	await expect(page.locator('#account-handle')).toHaveCount(0);

	// Read again by itself, it shows as soon as it answers.
	await page.unroute('**/rest/v1/rpc/my_profile');
	await expect(page.locator('#account-handle')).toHaveValue('giulia_r', { timeout: 10_000 });

	// The providers alone failing leaves the profile as it is.
	await page.route('**/auth/v1/user', (route) => route.abort());
	await page.reload();
	await expect(page.locator('#account-handle')).toHaveValue('giulia_r');
});

test('the profile is read once when the page opens', async ({ page }) => {
	const state = await mockSupabase(page);
	state.profile = { handle: 'giulia_r', display_name: 'Giulia', birth_year: null };
	await signIn(page);
	await expect(page.locator('#account-handle')).toHaveValue('giulia_r');
	const before = state.calls.length;
	await page.reload();
	await expect(page.locator('#account-handle')).toHaveValue('giulia_r');
	expect(state.calls.slice(before).filter((c) => c.fn === 'my_profile')).toHaveLength(1);
});

test('signed in, a provider that could not be tied says why', async ({ page }) => {
	await mockSupabase(page);
	await signIn(page);
	await page.goto('/account?error=server_error&error_code=identity_already_exists');
	await expect(page.getByTestId('account-email')).toBeVisible();
	await expect(page.getByTestId('account-error')).toContainText('già collegato a un altro account');
});
