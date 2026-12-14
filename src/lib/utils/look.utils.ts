import { LOOKS, type LookId } from '#lib/constants/looks.constants.js';

/** The look a query value names, or `undefined` when it names none. */
export const lookFromParam = (value: string | null): LookId | undefined =>
	LOOKS.find((id) => id === value);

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
