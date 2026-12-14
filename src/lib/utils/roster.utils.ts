import type { SquadPresence } from '#lib/types/presence.js';
import type { AthleteStatus, AthleteSummary, Trend } from '#lib/types/roster.js';
import type { RemoteResult } from '#lib/types/result.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';

const TREND_WINDOW = 3;
const TREND_MIN_DELTA = 3;

const athleteStatus = (presence: SquadPresence | undefined): AthleteStatus =>
	isNullish(presence) ? 'offline' : presence.status === 'block' ? 'block' : 'online';

const STATUS_RANK: Record<AthleteStatus, number> = { block: 2, online: 1, offline: 0 };

export const indexOf = (row: RemoteResult): number | undefined => row.params?.index;

export const trendOf = (indices: number[]): Trend => {
	if (indices.length < TREND_WINDOW * 2) {
		return 'flat';
	}

	const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
	const recent = mean(indices.slice(-TREND_WINDOW));
	const before = mean(indices.slice(-TREND_WINDOW * 2, -TREND_WINDOW));
	const delta = recent - before;

	return delta >= TREND_MIN_DELTA ? 'up' : delta <= -TREND_MIN_DELTA ? 'down' : 'flat';
};

/**
 * One row per athlete: everyone who ever submitted a block, plus anyone
 * currently present on the channel even with no block yet. Results arrive
 * newest first from `list_results`.
 */
export const buildRoster = ({
	results,
	presences
}: {
	results: RemoteResult[];
	presences: SquadPresence[];
}): AthleteSummary[] => {
	const byName = new Map<string, RemoteResult[]>();

	for (const row of results) {
		byName.set(row.athlete, [...(byName.get(row.athlete) ?? []), row]);
	}

	for (const p of presences) {
		if (p.role === 'athlete' && !byName.has(p.name)) {
			byName.set(p.name, []);
		}
	}

	const roster = [...byName.entries()].map(([name, rows]): AthleteSummary => {
		const presence = presences.find((p) => p.role === 'athlete' && p.name === name);
		const chronological = rows.slice().reverse();
		const indices = chronological.map(indexOf).filter(nonNullish);
		const accuracies = chronological.map((r) => Number(r.accuracy));
		const mean = (xs: number[]) => (xs.length > 0 ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

		return {
			name,
			blocks: rows.length,
			lastAt: rows[0]?.created_at,
			lastIndex: indices.at(-1),
			meanAccuracy: mean(accuracies),
			meanIndex: Math.round(mean(indices)),
			indices,
			trend: trendOf(indices),
			presence,
			status: athleteStatus(presence)
		};
	});

	// In a block first, then online, then away; then by most recent block.
	return roster.sort((a, b) => {
		const rank = STATUS_RANK[b.status] - STATUS_RANK[a.status];

		if (rank !== 0) {
			return rank;
		}

		return (b.lastAt ?? '').localeCompare(a.lastAt ?? '');
	});
};
