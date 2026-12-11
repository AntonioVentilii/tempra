import { SUPPORTED_LOCALES } from '#lib/constants/locale.constants.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { shareLocale, sharePage, shareSlug } from '#lib/utils/share.utils.js';
import type { EntryGenerator, RequestHandler } from './$types';

// One static page per language: `/en` and `/pt-br` give a link preview in that language.
// Static routes (`/athlete`, `/coach`, ...) win over this one; any other segment is a 404.
export const prerender = true;

export const entries: EntryGenerator = () =>
	SUPPORTED_LOCALES.map((locale) => ({ slug: shareSlug(locale) }));

export const GET: RequestHandler = ({ params }) => {
	const locale = shareLocale(params.slug);

	return nonNullish(locale)
		? new Response(sharePage({ locale }), {
				headers: { 'content-type': 'text/html; charset=utf-8' }
			})
		: new Response('Not found', { status: 404 });
};
