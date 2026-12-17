import type { Locale } from '#lib/constants/locale.constants.js';
import type { RemoteResult } from '#lib/types/result.js';
import type { I18nKey } from '#lib/utils/i18n.utils.js';
import { resultTextsOf, type ResultTexts } from '#lib/utils/result.utils.js';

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

/** A cell that shows one of a block's texts. */
const textOf =
	(text: keyof ResultTexts): ResultColumn['cell'] =>
	(params) =>
		resultTextsOf(params)[text];

/** What a block shows, in every list of blocks: the squad's latest and one athlete's history. */
export const BLOCK_COLUMNS: ResultColumn[] = [
	{ head: 'coach.results.when', cell: textOf('when'), numeric: false },
	{ head: 'coach.results.diff', cell: textOf('difficulty'), numeric: true },
	{ head: 'coach.results.score', cell: textOf('score'), numeric: true },
	{ head: 'coach.results.accuracy', cell: textOf('accuracy'), numeric: true },
	{ head: 'coach.results.rt', cell: textOf('rt'), numeric: true },
	{ head: 'coach.results.index', cell: textOf('index'), numeric: true }
];

/** The squad's latest blocks: whose, then the block. */
export const SQUAD_COLUMNS: ResultColumn[] = [ATHLETE_COLUMN, ...BLOCK_COLUMNS];
