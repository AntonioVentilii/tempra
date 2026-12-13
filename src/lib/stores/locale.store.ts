import { browser } from '$app/env';
import {
	DEFAULT_LOCALE,
	LOCALE_STORAGE_KEY,
	SUPPORTED_LOCALES,
	type Locale
} from '#lib/constants/locale.constants.js';
import { setAnalyticsContext, track } from '#lib/services/analytics.service.js';
import { matchLocale } from '#lib/utils/i18n.utils.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { readLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { get, writable } from 'svelte/store';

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

localeStore.subscribe((locale) => setAnalyticsContext({ locale }));

export const setLocale = (locale: Locale) => {
	track('locale_changed', { from: get(localeStore), to: locale });
	writeLocal(LOCALE_STORAGE_KEY, locale);
	localeStore.set(locale);
};
