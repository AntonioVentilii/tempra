import type { SquadPresence } from '#lib/types/presence.js';

export type Trend = 'up' | 'down' | 'flat';

/** Where an athlete is right now: playing a block, on the app, or away. */
export type AthleteStatus = 'block' | 'online' | 'offline';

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
	presence: SquadPresence | undefined;
	status: AthleteStatus;
}
