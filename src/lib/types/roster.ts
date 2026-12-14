import type { SquadPresence } from '#lib/types/presence.js';

export type Trend = 'up' | 'down' | 'flat';

/** Where an athlete is right now: playing a block, on the app, or away. */
export type AthleteStatus = 'block' | 'online' | 'offline';

/**
 * One athlete over the squad's latest results that the coach page reads (`list_results` caps them),
 * so the counts and sums (blocks, XP, means) cover that window, not a squad's whole history.
 */
export interface AthleteSummary {
	name: string;
	blocks: number;
	lastAt: string | undefined;
	lastIndex: number | undefined;
	meanAccuracy: number;
	meanIndex: number;
	/** Indices in chronological order, for the sparkline. */
	indices: number[];
	trend: Trend;
	/** Sum of the athlete's block scores in the window: the XP a look turns into a level. */
	xp: number;
	presence: SquadPresence | undefined;
	status: AthleteStatus;
}
