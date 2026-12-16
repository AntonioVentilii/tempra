import type { Locale } from '#lib/constants/locale.constants.js';
import { LOOKS, type LookId } from '#lib/types/look.js';
import { t, type I18nKey } from '#lib/utils/i18n.utils.js';

/** The look a value names (a query parameter, a saved choice, a squad's config), or `undefined`. */
export const knownLook = (value: unknown): LookId | undefined => LOOKS.find((id) => id === value);

/**
 * A registry of views that asks `current()` on every read: that look's view, or the fallback's
 * where it has none. Reads made in `$derived` or in markup follow a change of `current()`.
 */
export const followingViews = <Views extends object, Id extends string>({
	entries,
	fallback,
	current
}: {
	entries: Record<Id, Partial<Views>>;
	fallback: Views;
	current: () => Id;
}): Views =>
	new Proxy(fallback, {
		get: (base, key) => entries[current()][key as keyof Views] ?? base[key as keyof Views]
	});

/** A look's name and one-line tagline, in the catalog's `look.<id>.*`. */
export const lookCopyOf = ({ id, locale }: { id: LookId; locale: Locale }) => ({
	name: t({ locale, key: `look.${id}.name` as I18nKey }),
	tagline: t({ locale, key: `look.${id}.tagline` as I18nKey })
});
