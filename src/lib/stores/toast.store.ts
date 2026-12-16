import { localeStore } from '#lib/stores/locale.store.js';
import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
import { get, writable } from 'svelte/store';

const TOAST_MS = 2400;

export const toastStore = writable<string | undefined>(undefined);

let timer: ReturnType<typeof setTimeout> | undefined;

export const toast = (message: string) => {
	toastStore.set(message);
	clearTimeout(timer);
	timer = setTimeout(() => toastStore.set(undefined), TOAST_MS);
};

/**
 * Copies the address of a page of this site and says so with `done`; where the clipboard is
 * refused, shows the address to copy by hand.
 */
export const copyLink = async ({ path, done }: { path: string; done: I18nKey }) => {
	const text = `${location.origin}${path}`;
	const message = t({ locale: get(localeStore), key: done });

	try {
		await navigator.clipboard.writeText(text);
		toast(message);
	} catch {
		window.prompt(message, text);
	}
};
