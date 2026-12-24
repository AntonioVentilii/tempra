import type { SquadPresence } from '#lib/types/presence.js';

export type Trend = 'up' | 'down' | 'flat';

/** Where an athlete is right now: playing a block, on the app, or away. */
export type AthleteStatus = 'block' | 'online' | 'offline';

/**
 * One athlete of the squad. Blocks and XP count every result (`athlete_totals`); the means, the
 * trend and the latest index read the latest results the coach page loads (`list_results` caps them).
 */
export interface AthleteSummary {
	name: string;
	blocks: number;
	lastAt: string | undefined;
	lastIndex: number | undefined;
	/** `undefined` with no block among the latest: there is nothing to average. */
	meanAccuracy: number | undefined;
	/** Indices in chronological order, for the sparkline. */
	indices: number[];
	trend: Trend;
	/** XP over every result of the athlete (`athlete_totals`): what a look turns into a level. */
	xp: number;
	presence: SquadPresence | undefined;
	status: AthleteStatus;
}
