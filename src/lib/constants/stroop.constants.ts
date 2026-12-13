import type { I18nKey } from '#lib/constants/messages/it.js';

/** A Stroop colour: its name, the short label of a button, and the ink itself. */
export interface StroopInk {
	key: I18nKey;
	// Button label: initials collide in some languages (pt-BR Vermelho / Verde).
	short: I18nKey;
	/** The ink on a dark ground. */
	hex: string;
	/** The same ink on a light ground, where the bright one fades: at least 3:1 on it, the bar for large text. */
	lightHex: string;
}

/** The inks belong to the game, not to a look: every look paints the stimulus and the buttons with them. */
export const STROOP_INKS: readonly StroopInk[] = [
	{ key: 'color.red', short: 'color.red.short', hex: '#ff5a5a', lightHex: '#e0352f' },
	{ key: 'color.green', short: 'color.green.short', hex: '#4fd38a', lightHex: '#13945a' },
	{ key: 'color.blue', short: 'color.blue.short', hex: '#6fa8ff', lightHex: '#2a63d4' },
	{ key: 'color.yellow', short: 'color.yellow.short', hex: '#ffc857', lightHex: '#b68100' }
];

/** The label colour on an ink button: dark enough on every ink. */
export const STROOP_LABEL_HEX = '#15181c';
