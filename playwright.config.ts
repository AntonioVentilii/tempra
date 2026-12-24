import { defineConfig, devices } from '@playwright/test';
import type { LookOptions } from './e2e/look';

const isCI = process.env.CI === 'true';

const PORT = 5173;
const BASE_URL = `http://localhost:${PORT}`;

const PHONE = { ...devices['Pixel 7'], defaultBrowserType: 'chromium' } as const;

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
		{ name: 'phone', use: PHONE },
		// Gioco, in preview, on a phone, through the specs of the surfaces it redraws.
		{
			name: 'gioco',
			testMatch: [
				'home.spec.ts',
				'athlete.spec.ts',
				'outbox.spec.ts',
				'coach.spec.ts',
				'invite.spec.ts',
				'haptics.spec.ts',
				'games.spec.ts',
				'stroop.spec.ts'
			],
			use: { ...PHONE, look: 'gioco' }
		},
		// Spogliatoio, in preview, on a phone, through the specs of the surfaces it redraws.
		{
			name: 'spogliatoio',
			testMatch: [
				'home.spec.ts',
				'athlete.spec.ts',
				'outbox.spec.ts',
				'haptics.spec.ts',
				'coach.spec.ts',
				'program.spec.ts',
				'invite.spec.ts',
				'games.spec.ts',
				'stroop.spec.ts'
			],
			use: { ...PHONE, look: 'spogliatoio' }
		},
		// Sprint, in preview, on a phone, through the specs of the surfaces it redraws.
		{
			name: 'sprint',
			testMatch: [
				'home.spec.ts',
				'athlete.spec.ts',
				'outbox.spec.ts',
				'haptics.spec.ts',
				'coach.spec.ts',
				'invite.spec.ts',
				'games.spec.ts',
				'stroop.spec.ts'
			],
			use: { ...PHONE, look: 'sprint' }
		}
	],
	webServer: {
		command: `npm run dev -- --port ${PORT} --strictPort`,
		url: BASE_URL,
		reuseExistingServer: !isCI,
		timeout: 120_000
	}
});
