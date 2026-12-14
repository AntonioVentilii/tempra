import { LOCALE_TAG, type Locale } from '#lib/constants/locale.constants.js';
import { GAME_KEYS, type GameKey } from '#lib/types/config.js';
import { t } from '#lib/utils/i18n.utils.js';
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
