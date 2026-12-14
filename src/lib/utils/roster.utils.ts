import { TOTALS_REFRESH_MS } from '#lib/constants/config.constants.js';
import type { Locale } from '#lib/constants/locale.constants.js';
import type { SquadPresence } from '#lib/types/presence.js';
import type { AthleteStatus, AthleteSummary, Trend } from '#lib/types/roster.js';
import type { AthleteTotals, RemoteResult } from '#lib/types/result.js';
import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import { NO_PROGRESS } from '#lib/utils/progress.utils.js';

const TREND_WINDOW = 3;
const TREND_MIN_DELTA = 3;

const athleteStatus = (presence: SquadPresence | undefined): AthleteStatus =>
	isNullish(presence) ? 'offline' : presence.status === 'block' ? 'block' : 'online';

const STATUS_RANK: Record<AthleteStatus, number> = { block: 2, online: 1, offline: 0 };

// FNV-1a, 32 bits: a small, stable hash, so a name maps to the same slot on every device.
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** One of `slots` for an athlete (a colour, a lane), from the name alone: the same on every device and every visit. */
export const athleteSlotOf = ({ name, slots }: { name: string; slots: number }): number => {
	let hash = FNV_OFFSET;

	for (let i = 0; i < name.length; i++) {
		hash = Math.imul(hash ^ name.charCodeAt(i), FNV_PRIME);
	}

	return (hash >>> 0) % slots;
};

/** How many athletes are playing a block right now. */
export const inBlockCount = (roster: readonly AthleteSummary[]): number =>
	roster.filter(({ status }) => status === 'block').length;

/** Where an athlete is, in words: in a block names the game being played. */
export const statusTextOf = ({
	athlete: { status, presence },
	locale
}: {
	athlete: AthleteSummary;
	locale: Locale;
}): string => {
	const text = t({ locale, key: `coach.status.${status}` });
	const game = presence?.game;

	if (status !== 'block' || isNullish(game)) {
		return text;
	}

	return `${text}: ${t({ locale, key: `game.${game}.name` as I18nKey })}`;
};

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
 * newest first from `list_results`, which caps them: the means and the trend
 * read that window, while XP and the block count come from `totals`, over
 * every result.
 */
export const buildRoster = ({
	results,
	presences,
	totals
}: {
	results: RemoteResult[];
	presences: SquadPresence[];
	totals: AthleteTotals[];
}): AthleteSummary[] => {
	const totalsByName = new Map(totals.map((row) => [row.athlete, row]));
	const byName = new Map<string, RemoteResult[]>(totals.map(({ athlete }) => [athlete, []]));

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

		const progress = totalsByName.get(name) ?? NO_PROGRESS;

		return {
			name,
			blocks: progress.blocks,
			lastAt: rows[0]?.created_at,
			lastIndex: indices.at(-1),
			meanAccuracy: mean(accuracies),
			meanIndex: Math.round(mean(indices)),
			indices,
			trend: trendOf(indices),
			xp: progress.xp,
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

/**
 * Whether the coach page asks for the athlete totals again: they read every result the squad
 * ever had, so only when the latest results changed, and at least every `TOTALS_REFRESH_MS`
 * for changes outside them (another device deleting an athlete's old blocks).
 */
export const totalsDue = ({
	latest,
	shown,
	totalsAt,
	now
}: {
	latest: readonly Pick<RemoteResult, 'id'>[];
	shown: readonly Pick<RemoteResult, 'id'>[];
	/** When the totals on screen were read. */
	totalsAt: number;
	now: number;
}): boolean =>
	latest[0]?.id !== shown[0]?.id ||
	latest.length !== shown.length ||
	now - totalsAt > TOTALS_REFRESH_MS;
