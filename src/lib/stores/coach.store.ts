import { setAnalyticsContext } from '#lib/services/analytics.service.js';
import { listMySquads } from '#lib/services/squad.service.js';
import { signInStore } from '#lib/stores/account.store.js';
import { localeStore } from '#lib/stores/locale.store.js';
import { leaveSquad, squadStore } from '#lib/stores/squad.store.js';
import { toast } from '#lib/stores/toast.store.js';
import type { CoachSession, MySquad } from '#lib/types/config.js';
import { reachableCoachSession, signedInUserId } from '#lib/utils/account.utils.js';
import { t } from '#lib/utils/i18n.utils.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import { athletePath } from '#lib/utils/paths.utils.js';
import { readLocal, removeLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { derived, get, writable } from 'svelte/store';

const KEY = 'coach';

/** The squad this device manages, with its coach key or the account that opens it. */
export const coachStore = writable<CoachSession | undefined>(readLocal<CoachSession>(KEY));

export const setCoachSession = (session: CoachSession) => {
	writeLocal(KEY, session);
	coachStore.set(session);
};

export const clearCoachSession = () => {
	removeLocal(KEY);
	coachStore.set(undefined);
};

/**
 * A squad of the signed-in person, opened where its role is used: one they coach becomes this
 * device's coach squad, one they train in opens on the athlete page, in place of the squad the device
 * was in. Answers the page to go to.
 */
export const openMySquad = ({
	squad: { code, name, role },
	account
}: {
	squad: MySquad;
	account: string | undefined;
}): string => {
	if (role === 'athlete') {
		const joined = get(squadStore);

		// The athlete page opens the squad the device is in: another one has to go first.
		if (nonNullish(joined) && joined.code !== code) {
			leaveSquad();
		}

		return athletePath(code);
	}

	setCoachSession({ code, name, account });

	return '/coach';
};

/** The squad open on this device: one opened with an account only while that account is in. */
export const openCoachSessionStore = derived([coachStore, signInStore], ([session, signIn]) =>
	reachableCoachSession({ session, signIn })
);

// Events name the squad on screen, never one its account no longer opens.
openCoachSessionStore.subscribe((session) => setAnalyticsContext({ coachCode: session?.code }));

/**
 * The squads of who is signed in, read again whenever no squad is open on this device (the start
 * screen) or the person changes; none while signed out. A late answer for a screen gone is dropped.
 */
export const mySquadsStore = derived(
	[coachStore, signInStore],
	([session, signIn], set) => {
		set([]);

		if (
			isNullish(signedInUserId(signIn)) ||
			nonNullish(reachableCoachSession({ session, signIn }))
		) {
			return;
		}

		let current = true;
		listMySquads()
			.then((list) => {
				if (current) {
					set(list);
				}
			})
			.catch(() => toast(t({ locale: get(localeStore), key: 'join.error.offline' })));

		return () => {
			current = false;
		};
	},
	[] as MySquad[]
);
