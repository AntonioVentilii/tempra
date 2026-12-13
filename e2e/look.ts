import { test as base } from '@playwright/test';
import { DEFAULT_LOOK, LOOK_PREVIEW_PARAM, type LookId } from '#lib/constants/looks.constants.js';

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
