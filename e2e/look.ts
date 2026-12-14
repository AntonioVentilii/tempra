import { test as base, type Page } from '@playwright/test';
import {
	DEFAULT_LOOK,
	LOOK_PREVIEW_PARAM,
	LOOK_STORAGE_KEY
} from '#lib/constants/looks.constants.js';
import type { LookId } from '#lib/types/look.js';

export interface LookOptions {
	/** The look the specs see: any other than the default opens through the dev preview (`?look=`). */
	look: LookId;
}

// A look holds from the page load it was named at, so only full loads carry it: links inside the app keep it.
const withLook = ({ url, look }: { url: string; look: LookId }) => {
	if (look === DEFAULT_LOOK) {
		return url;
	}

	const target = new URL(url, 'http://localhost');
	target.searchParams.set(LOOK_PREVIEW_PARAM, look);

	return `${target.pathname}${target.search}${target.hash}`;
};

/** Playwright's `test` with a `look` option: `page.goto` opens every page in that look. */
export const test = base.extend<LookOptions>({
	look: [DEFAULT_LOOK, { option: true }],
	page: async ({ page, look }, use) => {
		const goto = page.goto.bind(page);
		page.goto = (url, options) => goto(withLook({ url, look }), options);
		await use(page);
	}
});

/** Marks "Ti piace così?" as already asked on every load, so its modal stays out of the way. */
export const skipLookOffer = (page: Page) =>
	page.addInitScript(
		(key) => localStorage.setItem(key, 'true'),
		`tempra.${LOOK_STORAGE_KEY.offered}`
	);
