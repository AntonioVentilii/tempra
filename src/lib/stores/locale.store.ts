import { browser } from '$app/env';
import {
	DEFAULT_LOCALE,
	LOCALE_STORAGE_KEY,
	SUPPORTED_LOCALES,
	type Locale
} from '#lib/constants/locale.constants.js';
import { matchLocale } from '#lib/utils/i18n.utils.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { readLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { writable } from 'svelte/store';

// A choice saved on the device wins; otherwise the browser languages in order of preference.
const detect = (): Locale => {
	const saved = readLocal<Locale>(LOCALE_STORAGE_KEY);

	if (nonNullish(saved) && SUPPORTED_LOCALES.includes(saved)) {
		return saved;
	}

	if (browser) {
		return matchLocale(navigator.languages ?? [navigator.language]) ?? DEFAULT_LOCALE;
	}

	return DEFAULT_LOCALE;
};

export const localeStore = writable<Locale>(detect());

export const setLocale = (locale: Locale) => {
	writeLocal(LOCALE_STORAGE_KEY, locale);
	localeStore.set(locale);
};
