import { LOCALE_TAG, type Locale } from '#lib/constants/locale.constants.js';
import { GAME_KEYS, type ConfigSwitch, type GameKey, type SquadConfig } from '#lib/types/config.js';
import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { formatWhen } from '#lib/utils/time.utils.js';

/** Adds or removes a game, keeping the games in their catalog order. */
export const toggleGame = ({ games, key }: { games: GameKey[]; key: GameKey }): GameKey[] =>
	games.includes(key)
		? games.filter((g) => g !== key)
		: GAME_KEYS.filter((g) => g === key || games.includes(g));

/** When the coach last published the parameters, in words; `undefined` before the first time. */
export const lastPublishedText = ({
	at,
	locale
}: {
	at: string | undefined;
	locale: Locale;
}): string | undefined =>
	isNullish(at)
		? undefined
		: t({
				locale,
				key: 'coach.publish.last',
				values: { when: formatWhen(at, LOCALE_TAG[locale]) }
			});

/**
 * The on/off parameters as a coach's form lists them, in this key order, with their label and the
 * hint behind the "i". A new switch in the config does not compile until it has its entry here.
 */
export const CONFIG_SWITCHES: Record<ConfigSwitch, { label: I18nKey; hint: I18nKey }> = {
	time_pressure: { label: 'coach.pressure', hint: 'coach.pressure.hint' },
	distractors: { label: 'coach.distractors', hint: 'coach.distractors.hint' },
	penalty_on_error: { label: 'coach.penalty', hint: 'coach.penalty.hint' },
	auto_adapt: { label: 'coach.adapt', hint: 'coach.adapt.hint' }
};

export const CONFIG_SWITCH_FIELDS = Object.keys(CONFIG_SWITCHES) as ConfigSwitch[];

/**
 * What an athlete's program changes from the program it starts from (the squad's, or the default
 * for an avulso athlete): only the fields that differ, so the others keep following it.
 */
export const programOverrides = ({
	base,
	program
}: {
	base: SquadConfig;
	program: SquadConfig;
}): Partial<SquadConfig> =>
	Object.fromEntries(
		Object.entries(program).filter(
			([key, value]) => JSON.stringify(value) !== JSON.stringify(base[key as keyof SquadConfig])
		)
	);
