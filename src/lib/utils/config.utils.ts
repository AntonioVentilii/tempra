import {
	BLOCK_DURATIONS_S,
	DEFAULT_SQUAD_CONFIG,
	DIFFICULTY_MAX,
	DIFFICULTY_MIN,
	GAME_DURATIONS_S,
	MIN_GAME_SLOT_S,
	ROUNDS
} from '#lib/constants/config.constants.js';
import { LOCALE_TAG, type Locale } from '#lib/constants/locale.constants.js';
import {
	GAME_KEYS,
	type BlockMode,
	type ConfigSwitch,
	type GameKey,
	type GameOrder,
	type SquadConfig
} from '#lib/types/config.js';
import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
import { knownLook } from '#lib/utils/look.utils.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { formatWhen } from '#lib/utils/time.utils.js';

/** Adds or removes a game, keeping the games in their catalog order. */
export const toggleGame = ({ games, key }: { games: GameKey[]; key: GameKey }): GameKey[] =>
	games.includes(key)
		? games.filter((g) => g !== key)
		: GAME_KEYS.filter((g) => g === key || games.includes(g));

/** When the coach last published the parameters, in words; `undefined` before the first time. */
export const lastPublishedText = ({
	at,
	locale
}: {
	at: string | undefined;
	locale: Locale;
}): string | undefined =>
	isNullish(at)
		? undefined
		: t({
				locale,
				key: 'coach.publish.last',
				values: { when: formatWhen(at, LOCALE_TAG[locale]) }
			});

/**
 * The on/off parameters as a coach's form lists them, in this key order, with their label and the
 * hint behind the "i". A new switch in the config does not compile until it has its entry here.
 */
export const CONFIG_SWITCHES: Record<ConfigSwitch, { label: I18nKey; hint: I18nKey }> = {
	time_pressure: { label: 'coach.pressure', hint: 'coach.pressure.hint' },
	distractors: { label: 'coach.distractors', hint: 'coach.distractors.hint' },
	penalty_on_error: { label: 'coach.penalty', hint: 'coach.penalty.hint' },
	auto_adapt: { label: 'coach.adapt', hint: 'coach.adapt.hint' }
};

export const CONFIG_SWITCH_FIELDS = Object.keys(CONFIG_SWITCHES) as ConfigSwitch[];

/**
 * What an athlete's program changes from the program it starts from (the squad's, or the default
 * for an avulso athlete): only the fields that differ, so the others keep following it.
 */
export const programOverrides = ({
	base,
	program
}: {
	base: SquadConfig;
	program: SquadConfig;
}): Partial<SquadConfig> =>
	Object.fromEntries(
		Object.entries(program).filter(
			([key, value]) => JSON.stringify(value) !== JSON.stringify(base[key as keyof SquadConfig])
		)
	);

/**
 * Every game order and every way a block ends, in the order a coach's form lists them, with what
 * each reads as. A new value of the type does not compile until it has its entry here.
 */
export const GAME_ORDER_LABELS: Record<GameOrder, I18nKey> = {
	set: 'coach.order.set',
	random: 'coach.order.random'
};

export const BLOCK_MODE_LABELS: Record<BlockMode, I18nKey> = {
	time: 'coach.mode.time',
	rounds: 'coach.mode.rounds'
};

type Program = Pick<SquadConfig, 'game_order' | 'block_mode' | 'rounds'>;

/**
 * The block's program as the app can run it: a value it does not know (written by hand through
 * `update_squad_config`, or by a newer app) falls back to the default.
 */
export const knownProgram = ({ game_order, block_mode, rounds }: Program): Program => ({
	game_order: Object.hasOwn(GAME_ORDER_LABELS, game_order)
		? game_order
		: DEFAULT_SQUAD_CONFIG.game_order,
	block_mode: Object.hasOwn(BLOCK_MODE_LABELS, block_mode)
		? block_mode
		: DEFAULT_SQUAD_CONFIG.block_mode,
	rounds: (ROUNDS as readonly number[]).includes(rounds) ? rounds : DEFAULT_SQUAD_CONFIG.rounds
});

/** A stored number the app can run with: a whole one between the two ends, or the default. */
const knownNumber = <T extends number>({
	value,
	min,
	max,
	fallback
}: {
	value: T;
	min: number;
	max: number;
	fallback: T;
}): T => (Number.isInteger(value) && value >= min && value <= max ? value : fallback);

/**
 * A stored program as this version runs it, the defaults filling what it lacks (a parameter newer
 * than the row) and what it cannot run, so a game always has its level and a block never ends
 * before its first game nor runs for hours. A look or a game it does not know (retired, or newer than the app) is left out:
 * the look starts from the default, the block plays the games that remain.
 */
export const normaliseConfig = (stored: Partial<SquadConfig>): SquadConfig => {
	const config = { ...DEFAULT_SQUAD_CONFIG, ...stored };

	return {
		...config,
		...knownProgram(config),
		difficulty: knownNumber({
			value: config.difficulty,
			min: DIFFICULTY_MIN,
			max: DIFFICULTY_MAX,
			fallback: DEFAULT_SQUAD_CONFIG.difficulty
		}),
		block_duration_s: knownNumber({
			value: config.block_duration_s,
			min: MIN_GAME_SLOT_S,
			max: Math.max(...BLOCK_DURATIONS_S),
			fallback: DEFAULT_SQUAD_CONFIG.block_duration_s
		}),
		game_duration_s: knownNumber({
			value: config.game_duration_s,
			min: 1,
			max: Math.max(...GAME_DURATIONS_S),
			fallback: DEFAULT_SQUAD_CONFIG.game_duration_s
		}),
		// A row written before the database checked it may hold something other than a list.
		games: Array.isArray(config.games)
			? config.games.filter((game) => GAME_KEYS.includes(game))
			: DEFAULT_SQUAD_CONFIG.games,
		look: knownLook(config.look) ?? DEFAULT_SQUAD_CONFIG.look
	};
};
