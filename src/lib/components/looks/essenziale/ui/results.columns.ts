import { LOCALE_TAG, type Locale } from '#lib/constants/locale.constants.js';
import type { RemoteResult } from '#lib/types/result.js';
import { formatPercent, formatRt, MISSING_VALUE } from '#lib/utils/format.utils.js';
import type { I18nKey } from '#lib/utils/i18n.utils.js';
import { indexOf } from '#lib/utils/roster.utils.js';
import { formatWhen } from '#lib/utils/time.utils.js';

/** One column of Essenziale's results lists: its heading and what each row shows in it. */
export interface ResultColumn {
	head: I18nKey;
	cell: (params: { row: RemoteResult; locale: Locale }) => string | number;
	/** Numbers line up on the right. */
	numeric: boolean;
}

const ATHLETE_COLUMN: ResultColumn = {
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
		cell: ({ row }) => formatPercent(Number(row.accuracy)),
		numeric: true
	},
	{ head: 'coach.results.rt', cell: ({ row }) => formatRt(row.mean_rt_ms), numeric: true },
	{ head: 'coach.results.index', cell: ({ row }) => indexOf(row) ?? MISSING_VALUE, numeric: true }
];

/** The squad's latest blocks: whose, then the block. */
export const SQUAD_COLUMNS: ResultColumn[] = [ATHLETE_COLUMN, ...BLOCK_COLUMNS];
