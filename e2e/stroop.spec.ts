import { expect, type Page } from '@playwright/test';
import { it } from '#lib/constants/messages/it.js';
import { STROOP_INKS } from '#lib/constants/stroop.constants.js';
import { test } from './look';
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

const startStroop = async (page: Page, difficulty: 3 | 4) => {
	await recordVibrations(page);
	await startBlock(page, { config: { difficulty, games: ['stroop'] } });
};

// The haptics tell a correct trial (15) from a wrong one (40), so they expose the score per tap.
test('tapping the ink colour counts as correct, any other colour as wrong', async ({ page }) => {
	await startStroop(page, 3);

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
test('from level 4 the button painted in the ink colour is correct', async ({ page }) => {
	await startStroop(page, 4);

	const ink = await page.locator('[data-stim]').evaluate((el) => getComputedStyle(el).color);
	const buttons = page.locator('[data-answer]');
	const backgrounds = await buttons.evaluateAll((els) =>
		els.map((el) => getComputedStyle(el).backgroundColor)
	);
	const labels = await buttons.allInnerTexts();
	const names = await buttons.evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
	const target = backgrounds.indexOf(ink);

	expect(target).toBeGreaterThanOrEqual(0);
	// Each visible label names another colour than the button's own.
	expect(labels.every((label, index) => !names[index]?.startsWith(label.trim()))).toBe(true);

	await buttons.nth(target).click();
	await expect.poll(() => vibrations(page)).toEqual([15]);
});

test('the time left empties little by little', async ({ page }) => {
	await startBlock(page, { config: { difficulty: 1, games: ['math'], time_pressure: true } });
	// First read well after the bar is drawn: reading it earlier would itself give it a style to move from.
	await page.waitForTimeout(1000);
	const left = await page
		.getByTestId('trial-timer')
		.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a);
	expect(left).toBeGreaterThan(0.5);
	expect(left).toBeLessThan(0.95);
});

test('under reduced motion the time left still shows, in steps', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await startBlock(page, { config: { difficulty: 1, games: ['math'], time_pressure: true } });
	const bar = page.getByTestId('trial-timer');
	const share = () => bar.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a);

	// Nothing else moves, what a look draws before or after an element included.
	const moving = await page.evaluate(() =>
		[...document.querySelectorAll('*')].flatMap((el) =>
			[undefined, '::before', '::after']
				.map((part) => getComputedStyle(el, part).animationName)
				.filter((name) => name !== 'none')
		)
	);
	expect(moving).toEqual([]);

	// Seven seconds a trial: after one the bar is neither full nor empty.
	await page.waitForTimeout(1000);
	expect(await share()).toBeGreaterThan(0.5);
	await expect.poll(share).toBeLessThan(0.9);
});
