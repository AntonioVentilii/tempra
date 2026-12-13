import { expect, test, type Page } from '@playwright/test';
import { LOOKS, type LookId } from '#lib/constants/looks.constants.js';
import { it } from '#lib/constants/messages/it.js';
import { STROOP_INKS } from '#lib/constants/stroop.constants.js';
import { startBlock } from './supabase-mock';
import { recordVibrations, vibrations } from './vibrations';

// `#rrggbb` as getComputedStyle reports it.
const rgbOf = (hex: string) => {
	const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

	return `rgb(${r}, ${g}, ${b})`;
};

// Ink colour of the stimulus (computed style) to the Italian name each answer button carries.
// The inks are the game's, not the look's: read them where the game keeps them, in both
// shades, so the check holds whichever look draws them.
const INK_NAME: Record<string, string> = Object.fromEntries(
	STROOP_INKS.flatMap((ink) => [ink.hex, ink.lightHex].map((hex) => [rgbOf(hex), it[ink.key]]))
);

const inkName = async (page: Page) => {
	const rgb = await page.locator('[data-stim]').evaluate((el) => getComputedStyle(el).color);

	return INK_NAME[rgb];
};

const startStroop = async (
	page: Page,
	{ difficulty, look }: { difficulty: 3 | 4; look: LookId }
) => {
	await recordVibrations(page);
	await startBlock(page, { config: { difficulty, games: ['stroop'] }, look });
};

// Every look paints the inks its own way: each one must still say which answer is right.
for (const look of LOOKS) {
	// The haptics tell a correct trial (15) from a wrong one (40), so they expose the score per tap.
	test(`${look}: tapping the ink colour counts as correct, any other colour as wrong`, async ({
		page
	}) => {
		await startStroop(page, { difficulty: 3, look });

		const ink = await inkName(page);
		expect(ink).toBeDefined();
		await page.locator(`[data-answer][aria-label="${ink}"]`).click();
		await expect.poll(() => vibrations(page)).toEqual([15]);

		// Wait out the pause between trials, then answer the next one wrong on purpose.
		await page.waitForTimeout(500);
		const next = await inkName(page);
		await page.locator(`[data-answer]:not([aria-label="${next}"])`).first().click();
		await expect.poll(() => vibrations(page)).toEqual([15, 40]);
	});

	// From level 4 the labels lie, the colours do not: the button painted like the ink is the answer.
	test(`${look}: from level 4 the button painted in the ink colour is correct`, async ({
		page
	}) => {
		await startStroop(page, { difficulty: 4, look });

		const ink = await page.locator('[data-stim]').evaluate((el) => getComputedStyle(el).color);
		const buttons = page.locator('[data-answer]');
		const backgrounds = await buttons.evaluateAll((els) =>
			els.map((el) => getComputedStyle(el).backgroundColor)
		);
		const labels = await buttons.allInnerTexts();
		const names = await buttons.evaluateAll((els) =>
			els.map((el) => el.getAttribute('aria-label'))
		);
		const target = backgrounds.indexOf(ink);

		expect(target).toBeGreaterThanOrEqual(0);
		// Each visible label names another colour than the button's own.
		expect(labels.every((label, index) => !names[index]?.startsWith(label.trim()))).toBe(true);

		await buttons.nth(target).click();
		await expect.poll(() => vibrations(page)).toEqual([15]);
	});
}
