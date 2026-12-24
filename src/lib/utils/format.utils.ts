import type { BlockResult } from '#lib/types/result.js';
import type { I18nKey } from '#lib/utils/i18n.utils.js';
import { isNullish } from '#lib/utils/nullish.utils.js';

/** A share from 0 to 1 as a whole percent: `0.873` reads `87%`. */
export const formatPercent = (share: number): string => `${Math.round(share * 100)}%`;

/** What a table cell shows for a value the block does not have. */
export const MISSING_VALUE = '–';

/** A mean reaction time, or a dash when the block had no correct answer to time. */
export const formatRt = (ms: number | null): string => (isNullish(ms) ? MISSING_VALUE : `${ms} ms`);

/** Up to two initials of a name, one per word, in capitals: what an avatar shows of it. */
export const initialsOf = (name: string): string =>
	name
		.trim()
		.split(/\s+/)
		.slice(0, 2)
		// Spread, a word gives whole code points: half of an emoji would draw as a broken box.
		.map((word) => [...word][0] ?? '')
		.join('')
		.toUpperCase();

/** The three numbers of a block every look shows beside its index, each with its catalog label. */
export const blockKpis = (
	result: Pick<BlockResult, 'accuracy' | 'mean_rt_ms' | 'score'>
): { key: I18nKey; value: string | number }[] => [
	{ key: 'summary.accuracy', value: formatPercent(result.accuracy) },
	{ key: 'summary.rt', value: formatRt(result.mean_rt_ms) },
	{ key: 'summary.score', value: result.score }
];
