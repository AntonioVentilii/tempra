// What a look's form controls share, so each look's input and action draw only their own look.
// What a look's form controls share, so each look's input and action draw only their own look.
import { ATHLETE_NAME_MAX, SQUAD_CODE_LENGTH } from '#lib/constants/config.constants.js';
import type { HTMLButtonAttributes, HTMLInputAttributes } from 'svelte/elements';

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

/** The props of a look's labelled input: its id and label, the bound value, its kind. */
export interface FieldProps extends Omit<HTMLInputAttributes, 'value'> {
	id: string;
	label: string;
	value: string;
	kind: FieldKind;
}

/** The props of a look's one action of a screen: a button, or, given only an `href`, a link that looks the same. */
export type ActionProps = { label: string } & (
	(HTMLButtonAttributes & { href?: undefined }) | { href: string; type?: undefined }
);
