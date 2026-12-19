import type { SquadConfig } from '#lib/types/config.js';
import type { I18nKey } from '#lib/utils/i18n.utils.js';

/** The values a preset sets: the rest of the parameters stay as the coach left them. */
type PresetValues = Pick<SquadConfig, 'difficulty' | 'block_mode' | 'block_duration_s'>;

/**
 * The coach's three paces, a quicker way to set the level and the length of a block (by time). A
 * preset only fills the parameters the form already has; publishing them is the same action.
 */
export const PRESETS: readonly { label: I18nKey; values: PresetValues }[] = [
	{
		label: 'coach.preset.light',
		values: { difficulty: 2, block_mode: 'time', block_duration_s: 60 }
	},
	{
		label: 'coach.preset.race',
		values: { difficulty: 3, block_mode: 'time', block_duration_s: 90 }
	},
	{
		label: 'coach.preset.max',
		values: { difficulty: 5, block_mode: 'time', block_duration_s: 120 }
	}
];

/** Where in `PRESETS` the parameters' preset is; -1 when, set by hand, they match none. */
export const presetIndexOf = (config: SquadConfig): number =>
	PRESETS.findIndex(({ values }) =>
		(Object.keys(values) as (keyof PresetValues)[]).every((key) => values[key] === config[key])
	);
