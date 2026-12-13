import type { GameModel, GameProps } from '#lib/types/game.js';
import { onMount, untrack } from 'svelte';

/**
 * Every game view starts with this while it initialises: it builds the model from
 * the view's props, read once since they are fixed for the mount, runs it on mount
 * and stops it on unmount. Pass `() => props`.
 */
export const mountGame = <M extends GameModel>(
	Model: new (props: GameProps) => M,
	props: () => GameProps
): M => {
	const game = new Model(untrack(props));
	onMount(game.start);

	return game;
};
