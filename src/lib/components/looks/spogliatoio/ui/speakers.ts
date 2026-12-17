import type { I18nKey } from '#lib/utils/i18n.utils.js';

/** Who speaks in the room besides the athletes: the name over their messages and their avatar's colour. */
export const SPEAKERS = {
	app: { key: 'app.name', tone: 'var(--fg)' },
	coach: { key: 'athlete.coach.message', tone: 'var(--accent)' }
} as const satisfies Record<string, { key: I18nKey; tone: string }>;

export type Speaker = keyof typeof SPEAKERS;
