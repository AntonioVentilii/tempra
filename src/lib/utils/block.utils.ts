import { BLOCK_TAIL_S, INTERSTITIAL_MS, MIN_GAME_SLOT_S } from '#lib/constants/config.constants.js';
import type { GameKey, SquadConfig } from '#lib/types/config.js';
import { shuffle } from '#lib/utils/random.utils.js';

type BlockSetup = Pick<
	SquadConfig,
	'games' | 'block_mode' | 'block_duration_s' | 'rounds' | 'game_duration_s'
>;

// A program saved with no game still plays one.
const playable = (games: GameKey[]): GameKey[] => (games.length > 0 ? games : ['stroop']);

/** Game slots in a block by rounds: every game, as many times as the rounds. */
const slotsOf = ({ games, rounds }: Pick<SquadConfig, 'games' | 'rounds'>): number =>
	playable(games).length * rounds;

/**
 * The games of one block in the order it plays them, round after round: the coach's, or shuffled
 * once for this block.
 */
export const blockOrder = ({
	games,
	game_order
}: Pick<SquadConfig, 'games' | 'game_order'>): GameKey[] => {
	const list = playable(games);

	return game_order === 'random' ? shuffle(list) : list;
};

/**
 * How long a block lasts, in whole seconds: the time the coach set, or by rounds every game slot
 * with the pause that announces it.
 */
export const blockLengthS = (config: BlockSetup): number =>
	config.block_mode === 'rounds'
		? Math.round(slotsOf(config) * (config.game_duration_s + INTERSTITIAL_MS / 1000))
		: config.block_duration_s;

/**
 * How long the next game lasts, in seconds, given the games already played and the seconds gone;
 * `undefined` when the block is over. By time the last game is cut to what is left, but never
 * below the shortest slot worth playing, and none starts in the block's tail; by rounds every game gets its full length.
 */
export const nextSlotS = ({
	config,
	played,
	elapsedS
}: {
	config: BlockSetup;
	played: number;
	elapsedS: number;
}): number | undefined => {
	if (config.block_mode === 'rounds') {
		return played < slotsOf(config) ? config.game_duration_s : undefined;
	}

	const remaining = config.block_duration_s - elapsedS;

	if (remaining <= BLOCK_TAIL_S) {
		return undefined;
	}

	return Math.max(MIN_GAME_SLOT_S, Math.min(config.game_duration_s, Math.floor(remaining)));
};
