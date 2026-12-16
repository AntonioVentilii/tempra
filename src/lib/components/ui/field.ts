import { ATHLETE_NAME_MAX, SQUAD_CODE_LENGTH } from '#lib/constants/config.constants.js';
import type { HTMLInputAttributes } from 'svelte/elements';

/** `code` a squad code: large, spaced, in capitals, never autofilled; `name` an athlete's; `text` any other line. */
export type FieldKind = 'code' | 'name' | 'text';

/** What every input of a kind takes, so a look's field passes only what is its own. */
export const FIELD_KIND: Record<FieldKind, HTMLInputAttributes> = {
	code: {
		inputmode: 'text',
		autocomplete: 'off',
		autocapitalize: 'characters',
		spellcheck: false,
		maxlength: SQUAD_CODE_LENGTH
	},
	name: { maxlength: ATHLETE_NAME_MAX, autocomplete: 'given-name' },
	text: {}
};
