import Pad from '#lib/components/looks/sprint/games/Pad.svelte';
import Stage from '#lib/components/looks/sprint/games/Stage.svelte';
import type { GameParts } from '#lib/types/look.js';

/** Sprint's game language: each trial runs into a lane, the answers are slanted blocks. */
export const SPRINT_GAME_PARTS: GameParts = { stage: Stage, answer: Pad };
