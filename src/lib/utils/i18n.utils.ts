import { HANDLE_MAX, HANDLE_MIN } from '#lib/constants/account.constants.js';
import { CONFIG_POLL_MS, RESULTS_POLL_MS } from '#lib/constants/config.constants.js';
import { DEFAULT_LOCALE, type Locale } from '#lib/constants/locale.constants.js';
import { en } from '#lib/constants/messages/en.js';
import { it, type I18nKey } from '#lib/constants/messages/it.js';
import { ptBR } from '#lib/constants/messages/pt-BR.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import {
	ADAPT_DOWN_ACCURACY,
	ADAPT_UP_ACCURACY,
	PENALTY_PER_ERROR
} from '#lib/utils/scoring.utils.js';
import { toSeconds } from '#lib/utils/time.utils.js';

const CATALOGS: Record<Locale, Record<I18nKey, string>> = { it, en, 'pt-BR': ptBR };

// Primary language subtag to the catalog that serves it: any Portuguese gets the Brazilian copy.
const BY_LANGUAGE: Record<string, Locale> = { it: 'it', en: 'en', pt: 'pt-BR' };

export type { I18nKey };

// The limits the copy names, in every language from where they are set.
const LIMITS: Record<string, number> = {
	configPollS: toSeconds(CONFIG_POLL_MS),
	resultsPollS: toSeconds(RESULTS_POLL_MS),
	errorPoints: PENALTY_PER_ERROR,
	adaptUp: ADAPT_UP_ACCURACY * 100,
	adaptDown: ADAPT_DOWN_ACCURACY * 100,
	handleMin: HANDLE_MIN,
	handleMax: HANDLE_MAX
};

/**
 * Translate a key; `{name}` placeholders are replaced from `values`, and the app's own limits
 * (`LIMITS`) by themselves.
 * Missing keys fall back to the default locale, then to the key itself,
 * so a catalog gap never blanks the UI.
 */
export const t = ({
	locale,
	key,
	values
}: {
	locale: Locale;
	key: I18nKey;
	values?: Record<string, string | number>;
}): string => {
	const raw = CATALOGS[locale][key] ?? CATALOGS[DEFAULT_LOCALE][key] ?? key;
	const known: Record<string, string | number> = { ...LIMITS, ...values };

	return raw.replace(/\{(\w+)\}/g, (match, name: string) => String(known[name] ?? match));
};

/**
 * First supported locale among the browser languages, in order of preference
 * (`navigator.languages`); `undefined` when none matches.
 */
export const matchLocale = (languages: readonly string[]): Locale | undefined => {
	for (const tag of languages) {
		const match = BY_LANGUAGE[tag.toLowerCase().split('-')[0]];

		if (nonNullish(match)) {
			return match;
		}
	}

	return undefined;
};
