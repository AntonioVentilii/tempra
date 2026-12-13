import { LOOKS, type LookId } from '#lib/constants/looks.constants.js';

/** The look a query value names, or `undefined` when it names none. */
export const lookFromParam = (value: string | null): LookId | undefined =>
	LOOKS.find((id) => id === value);
