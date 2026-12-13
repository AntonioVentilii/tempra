import { expect, test } from '@playwright/test';
import { LOOKS } from '#lib/constants/looks.constants.js';
import { GAME_KEYS } from '#lib/types/config.js';
import { startBlock } from './supabase-mock';
import { recordVibrations, vibrations } from './vibrations';

// Taps a few times: a tap between Go/No-Go stimuli, or on the first N-back letters, reports nothing.
const TAPS = 10;
const TAP_GAP_MS = 400;

// Each look draws every game with its own view: each view must take an answer and report it.
for (const look of LOOKS) {
	for (const game of GAME_KEYS) {
		test(`${look}: ${game} takes an answer and reports it`, async ({ page }) => {
			await recordVibrations(page);
			await startBlock(page, { config: { difficulty: 1, games: [game] }, look });
			await expect(page.locator('html')).toHaveAttribute('data-look', look);

			for (let tap = 0; tap < TAPS && (await vibrations(page)).length === 0; tap++) {
				await page.locator('[data-answer]:enabled').first().click();
				await page.waitForTimeout(TAP_GAP_MS);
			}

			expect(await vibrations(page)).not.toEqual([]);
		});
	}
}
