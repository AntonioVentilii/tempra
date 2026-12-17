import Pad from '#lib/components/looks/spogliatoio/games/Pad.svelte';
import Stage from '#lib/components/looks/spogliatoio/games/Stage.svelte';
import type { GameParts } from '#lib/types/look.js';

/** Spogliatoio's game language: the stimulus on a card like a big message, the answers as large rounded pads. */
export const SPOGLIATOIO_GAME_PARTS: GameParts = { stage: Stage, answer: Pad };
