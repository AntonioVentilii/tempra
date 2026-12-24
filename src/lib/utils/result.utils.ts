import { LOCALE_TAG, type Locale } from '#lib/constants/locale.constants.js';
import type { RemoteResult } from '#lib/types/result.js';
import { formatPercent, formatRt, MISSING_VALUE } from '#lib/utils/format.utils.js';
import { indexOf } from '#lib/utils/roster.utils.js';
import { formatWhen } from '#lib/utils/time.utils.js';

/** What a block a coach reads says, each part written once for every look's list of results. */
export interface ResultTexts {
	when: string;
	difficulty: number;
	score: number;
	accuracy: string;
	rt: string;
	index: number | string;
}

export const resultTextsOf = ({
	row,
	locale
}: {
	row: RemoteResult;
	locale: Locale;
}): ResultTexts => ({
	when: formatWhen({ iso: row.created_at, locale: LOCALE_TAG[locale] }),
	difficulty: row.difficulty,
	score: row.score,
	accuracy: formatPercent(Number(row.accuracy)),
	rt: formatRt(row.mean_rt_ms),
	index: indexOf(row) ?? MISSING_VALUE
});
