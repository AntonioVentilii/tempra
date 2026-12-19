import { supabase } from '#lib/services/supabase.service.js';
import type { SquadPresence } from '#lib/types/presence.js';
import { nonNullish } from '#lib/utils/nullish.utils.js';

// Broadcasts on the squad topic are signals, never data: any client holding the
// code can send one, so a listener only reads again through an RPC.
// Why: docs/ai/backend/README.md, Realtime.
const RESULT_EVENT = 'result';
// Sent by signal_squad_config() (supabase/migrations/), when the squad's program or an
// athlete's own changes, on the same `squad:<code>` topic: change both together.
const CONFIG_EVENT = 'config';

export interface SquadChannel {
	/** Announce this device's state to everyone on the squad channel (no-op until the socket is live). */
	track: (presence: SquadPresence) => Promise<void>;
	/** Tell the coach a block just landed, so the panel reads results again without waiting for the poll. */
	announceResult: () => Promise<void>;
	leave: () => void;
}

/**
 * One Realtime channel per squad carries three things: a "config changed"
 * signal broadcast by Postgres (coach → athletes), presence (who is online and what they are
 * doing) and a "result added" signal (athlete → coach). Callers keep a slow poll
 * as a fallback: phones suspend sockets, gyms have bad reception.
 */
export const joinSquadChannel = ({
	code,
	presenceKey,
	onConfigChanged,
	onResultAdded,
	onPresence,
	onStatus
}: {
	code: string;
	presenceKey: string;
	onConfigChanged?: () => void;
	onResultAdded?: () => void;
	onPresence?: (presences: SquadPresence[]) => void;
	onStatus?: (live: boolean) => void;
}): SquadChannel => {
	const channel = supabase().channel(`squad:${code}`, {
		config: { presence: { key: presenceKey }, broadcast: { self: false } }
	});

	const listen = (event: string, onSignal?: () => void) => {
		if (nonNullish(onSignal)) {
			channel.on('broadcast', { event }, () => onSignal());
		}
	};
	listen(CONFIG_EVENT, onConfigChanged);
	listen(RESULT_EVENT, onResultAdded);

	if (nonNullish(onPresence)) {
		channel.on('presence', { event: 'sync' }, () => {
			const state = channel.presenceState<SquadPresence>();
			// Each key can hold several entries (two tabs of the same athlete): keep the newest.
			const latest = Object.values(state).flatMap((entries) =>
				entries.length > 0 ? [entries.reduce((a, b) => (a.since > b.since ? a : b))] : []
			);
			onPresence(latest);
		});
	}

	let live = false;
	channel.subscribe((status) => {
		live = status === 'SUBSCRIBED';
		onStatus?.(live);
	});

	return {
		track: async (presence) => {
			if (live) {
				await channel.track(presence);
			}
		},
		announceResult: async () => {
			// Without a live socket the coach's poll picks the result up anyway.
			if (live) {
				await channel.send({ type: 'broadcast', event: RESULT_EVENT, payload: {} });
			}
		},
		leave: () => {
			void supabase().removeChannel(channel);
		}
	};
};
