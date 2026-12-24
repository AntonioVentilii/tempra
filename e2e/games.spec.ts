import { expect } from '@playwright/test';
import { GAME_KEYS } from '#lib/types/config.js';
import { test } from './look';
import { startBlock } from './supabase-mock';
import { recordVibrations, vibrations } from './vibrations';

// Every look draws each game, with a view of its own or the shared one: each view must take an answer and report it. With
// no time pressure only an answer makes these games vibrate; the two that also report by
// themselves have a test of their own below.
for (const game of GAME_KEYS.filter((key) => key !== 'gonogo' && key !== 'nback')) {
	test(`${game} takes an answer and reports it`, async ({ page, look }) => {
		await recordVibrations(page);
		await startBlock(page, { config: { difficulty: 1, games: [game] } });
		await expect(page.locator('html')).toHaveAttribute('data-look', look);

		await page.locator('[data-answer]:enabled').first().click();
		await expect.poll(() => vibrations(page)).toHaveLength(1);
	});
}

test('gonogo takes a tap on go', async ({ page }) => {
	await recordVibrations(page);
	await startBlock(page, { config: { difficulty: 1, games: ['gonogo'] } });

	// Tapped by the page as soon as the word shows: the stimulus lasts less than a second. A go let
	// pass vibrates as an error (40), a tap on it as right (15).
	await page.evaluate(
		() =>
			new Promise<void>((resolve) => {
				const tap = () => {
					const word = document.querySelector('[data-stim]')?.textContent?.trim();

					if (word === 'GO') {
						document.querySelector<HTMLElement>('[data-answer]')?.click();
						resolve();
					} else {
						requestAnimationFrame(tap);
					}
				};
				tap();
			})
	);
	await expect.poll(() => vibrations(page)).toContain(15);
});

test('nback takes an answer to the first letter', async ({ page }) => {
	await recordVibrations(page);
	await startBlock(page, { config: { difficulty: 1, games: ['nback'] } });

	// Nothing to compare the first letter with, so letting it pass says nothing: a vibration within
	// its two seconds can only come from the tap.
	await page.locator('[data-answer]:enabled').first().click();
	await expect.poll(() => vibrations(page), { timeout: 1500 }).toHaveLength(1);
});
