import type { Page } from '@playwright/test';

const KEY = 'tempra.test.vibrations';

/** Records every `navigator.vibrate` call of the page, across reloads: haptics expose each trial's outcome. */
export const recordVibrations = (page: Page) =>
	page.addInitScript((key) => {
		navigator.vibrate = (pattern) => {
			const calls = JSON.parse(sessionStorage.getItem(key) ?? '[]');
			sessionStorage.setItem(key, JSON.stringify([...calls, pattern]));

			return true;
		};
	}, KEY);

/** The patterns vibrated so far: 15 a correct trial, 40 a wrong one. */
export const vibrations = (page: Page) =>
	page.evaluate((key) => JSON.parse(sessionStorage.getItem(key) ?? '[]'), KEY);
