import { athleteSlotOf } from '#lib/utils/roster.utils.js';

/** The tokens a look paints its athletes in, set in its `[data-look]` block in app.css by any look that colours them. */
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
