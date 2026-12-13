import { defineConfig, devices } from '@playwright/test';
import type { LookOptions } from './e2e/look';

const isCI = process.env.CI === 'true';

const BASE_URL = 'http://localhost:5173';

export default defineConfig<LookOptions>({
	testDir: 'e2e',
	testMatch: ['**/*.spec.ts'],
	timeout: 60_000,
	fullyParallel: true,
	forbidOnly: isCI,
	retries: isCI ? 1 : 0,
	reporter: isCI ? [['html', { open: 'never' }], ['list']] : 'list',
	use: {
		baseURL: BASE_URL,
		// The UI follows the browser language; the specs are written against the Italian copy.
		locale: 'it-IT',
		testIdAttribute: 'data-tid',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure'
	},
	projects: [
		{ name: 'chromium', use: devices['Desktop Chrome'] },
		{ name: 'phone', use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium' } },
		// Every other look, on a phone, through the specs written against its views.
		{
			name: 'essenziale',
			testMatch: ['home.spec.ts', 'games.spec.ts', 'stroop.spec.ts', 'coach.spec.ts'],
			use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium', look: 'essenziale' }
		}
	],
	webServer: {
		command: 'npm run dev -- --port 5173 --strictPort',
		url: BASE_URL,
		reuseExistingServer: !isCI,
		timeout: 120_000
	}
});
