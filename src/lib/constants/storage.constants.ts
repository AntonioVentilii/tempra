import { ANALYTICS_STORAGE_KEY } from '#lib/constants/analytics.constants.js';
import { LOCALE_STORAGE_KEY } from '#lib/constants/locale.constants.js';

/** Every key Tempra saves in localStorage starts with this. */
export const STORAGE_PREFIX = 'tempra.';

/**
 * What erasing the device keeps: the language, and analytics erasures the server has not
 * confirmed yet, so they are retried after the reload.
 */
export const ERASE_KEEP_KEYS = [LOCALE_STORAGE_KEY, ANALYTICS_STORAGE_KEY.forget];
