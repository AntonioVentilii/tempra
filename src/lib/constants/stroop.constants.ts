import type { I18nKey } from '#lib/constants/messages/it.js';

/** A Stroop colour: its name and the ink itself. */
export interface StroopInk {
	key: I18nKey;
	/** The ink on a dark ground. */
	hex: string;
	/** The same ink on a light ground, where the bright one fades: at least 3:1 on it, the bar for large text. */
	lightHex: string;
}

/** The inks belong to the game, not to a look: every look paints the stimulus and the buttons with them. */
export const STROOP_INKS: readonly StroopInk[] = [
	{ key: 'color.red', hex: '#ff5a5a', lightHex: '#e0352f' },
	{ key: 'color.green', hex: '#4fd38a', lightHex: '#13945a' },
	{ key: 'color.blue', hex: '#6fa8ff', lightHex: '#2a63d4' },
	{ key: 'color.yellow', hex: '#ffc857', lightHex: '#b68100' }
];

/** The label colour on an ink button: dark enough on every ink. */
export const STROOP_LABEL_HEX = '#15181c';
