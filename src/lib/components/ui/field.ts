import { ATHLETE_NAME_MAX, SQUAD_CODE_LENGTH } from '#lib/constants/config.constants.js';
import type { HTMLInputAttributes } from 'svelte/elements';

/** `code` a squad code: never autofilled, in capitals; `name` an athlete's; `text` any other line. */
export type FieldKind = 'code' | 'name' | 'text';

/** What every input of a kind takes, so a look's field and its views pass only what is their own. */
export const FIELD_ATTRS: Record<FieldKind, HTMLInputAttributes> = {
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
