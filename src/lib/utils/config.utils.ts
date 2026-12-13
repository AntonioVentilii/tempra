import { GAME_KEYS, type GameKey } from '#lib/types/config.js';

/** Adds or removes a game, keeping the games in their catalog order. */
export const toggleGame = ({ games, key }: { games: GameKey[]; key: GameKey }): GameKey[] =>
	games.includes(key)
		? games.filter((g) => g !== key)
		: GAME_KEYS.filter((g) => g === key || games.includes(g));
