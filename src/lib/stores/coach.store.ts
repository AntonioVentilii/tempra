import { setAnalyticsContext } from '#lib/services/analytics.service.js';
import { listMySquads } from '#lib/services/squad.service.js';
import { signInStore } from '#lib/stores/account.store.js';
import { localeStore } from '#lib/stores/locale.store.js';
import { toast } from '#lib/stores/toast.store.js';
import type { CoachSession, MySquad } from '#lib/types/config.js';
import { reachableCoachSession, signedInUserId } from '#lib/utils/account.utils.js';
import { t } from '#lib/utils/i18n.utils.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
import { athletePath } from '#lib/utils/paths.utils.js';
import { untilRead } from '#lib/utils/retry.utils.js';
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
 * device's coach squad, one they train in opens on the athlete page. Answers the page to go to.
 */
export const openMySquad = ({
	squad: { code, name, role },
	account
}: {
	squad: MySquad;
	account: string | undefined;
}): string => {
	if (role === 'athlete') {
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
		const stop = untilRead({
			read: async () => {
				const list = await listMySquads();

				if (current) {
					set(list);
				}
			},
			onFailure: () => toast(t({ locale: get(localeStore), key: 'join.error.offline' }))
		});

		return () => {
			current = false;
			stop();
		};
	},
	[] as MySquad[]
);
