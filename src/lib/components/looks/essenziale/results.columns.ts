import { LOCALE_TAG, type Locale } from '#lib/constants/locale.constants.js';
import type { RemoteResult } from '#lib/types/result.js';
import type { I18nKey } from '#lib/utils/i18n.utils.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';
import { indexOf } from '#lib/utils/roster.utils.js';
import { formatWhen } from '#lib/utils/time.utils.js';

/** One column of Essenziale's results lists: its heading and what each row shows in it. */
export interface ResultColumn {
	head: I18nKey;
	cell: (params: { row: RemoteResult; locale: Locale }) => string | number;
	/** Numbers line up on the right. */
	numeric: boolean;
}

const MISSING = '–';

export const ATHLETE_COLUMN: ResultColumn = {
	head: 'coach.results.athlete',
	cell: ({ row }) => row.athlete,
	numeric: false
};

/** What a block shows, in every list of blocks: the squad's latest and one athlete's history. */
export const BLOCK_COLUMNS: ResultColumn[] = [
	{
		head: 'coach.results.when',
		cell: ({ row, locale }) => formatWhen(row.created_at, LOCALE_TAG[locale]),
		numeric: false
	},
	{ head: 'coach.results.diff', cell: ({ row }) => row.difficulty, numeric: true },
	{ head: 'coach.results.score', cell: ({ row }) => row.score, numeric: true },
	{
		head: 'coach.results.accuracy',
		cell: ({ row }) => `${Math.round(Number(row.accuracy) * 100)}%`,
		numeric: true
	},
	{
		head: 'coach.results.rt',
		cell: ({ row }) => (nonNullish(row.mean_rt_ms) ? `${row.mean_rt_ms} ms` : MISSING),
		numeric: true
	},
	{ head: 'coach.results.index', cell: ({ row }) => indexOf(row) ?? MISSING, numeric: true }
];
