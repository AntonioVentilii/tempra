import { athleteSlotOf } from '#lib/utils/roster.utils.js';

/** The tokens Gioco paints its athletes in, under `[data-look='gioco']` in app.css. */
export const ATHLETE_TONES = [
	'--athlete-1',
	'--athlete-2',
	'--athlete-3',
	'--athlete-4',
	'--athlete-5',
	'--athlete-6'
] as const;

/** An athlete's colour on the roster, from the name alone. */
export const athleteColorOf = (name: string): string =>
	`var(${ATHLETE_TONES[athleteSlotOf({ name, slots: ATHLETE_TONES.length })]})`;
