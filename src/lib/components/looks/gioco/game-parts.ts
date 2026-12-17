import Pad from '#lib/components/looks/gioco/games/Pad.svelte';
import Stage from '#lib/components/looks/gioco/games/Stage.svelte';
import type { GameParts } from '#lib/types/look.js';

/** Gioco's game language: Tempo's track over the stimulus card, the answers as pads that press down. */
export const GIOCO_GAME_PARTS: GameParts = { stage: Stage, answer: Pad };
