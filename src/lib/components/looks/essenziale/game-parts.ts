import Stage from '#lib/components/looks/essenziale/games/Stage.svelte';
import Zone from '#lib/components/looks/essenziale/games/Zone.svelte';
import type { GameParts } from '#lib/types/look.js';

/** Essenziale's game language: the stimulus alone and huge, the answers as full-bleed zones. */
export const ESSENZIALE_GAME_PARTS: GameParts = { stage: Stage, answer: Zone };
