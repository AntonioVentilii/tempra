import type { SquadPresence } from '#lib/types/presence.js';

export type Trend = 'up' | 'down' | 'flat';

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
}
