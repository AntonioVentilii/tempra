import { HANDLE_PATTERN } from '#lib/constants/account.constants.js';

/** A handle as typed, the way it is stored: no spaces around, lower case. */
export const normaliseHandle = (typed: string): string => typed.trim().toLowerCase();

/** Whether a stored handle has the allowed shape. */
export const isValidHandle = (handle: string): boolean => HANDLE_PATTERN.test(handle);
