import { isNullish } from '#lib/utils/nullish.utils.js';

/** A share from 0 to 1 as a whole percent: `0.873` reads `87%`. */
export const formatPercent = (share: number): string => `${Math.round(share * 100)}%`;

/** A mean reaction time, or a dash when the block had no correct answer to time. */
export const formatRt = (ms: number | null): string => (isNullish(ms) ? '–' : `${ms} ms`);
