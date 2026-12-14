import { browser, dev } from '$app/env';
import {
	DEFAULT_LOOK,
	LOOK_PREVIEW_PARAM,
	LOOK_STORAGE_KEY
} from '#lib/constants/looks.constants.js';
import { setAnalyticsContext, track } from '#lib/services/analytics.service.js';
import { squadStore } from '#lib/stores/squad.store.js';
import type { LookChangeSource } from '#lib/types/analytics.js';
import type { LookId } from '#lib/types/look.js';
import { knownLook } from '#lib/utils/look.utils.js';
import { readLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { derived, get, writable } from 'svelte/store';

// `dev` is false in every build, so the preview never reaches the site or the apps.
const preview: LookId | undefined =
	dev && browser
		? knownLook(new URLSearchParams(location.search).get(LOOK_PREVIEW_PARAM))
		: undefined;

/** The look this device picked, if it ever did. Nobody picks up front: everyone starts from a default. */
const pickStore = writable<LookId | undefined>(knownLook(readLocal(LOOK_STORAGE_KEY.pick)));

/** While a block runs the look holds still: a swap would remount the game in the middle of it. */
const heldStore = writable(false);

/**
 * The look on screen: the dev preview, else this device's pick, else the look of the squad it
 * joined, else the app's. The view registries, `<html data-look>` and every analytics event
 * follow it, so a change redraws the whole screen; one that arrives during a block waits for its end.
 */
export const lookStore = derived<[typeof pickStore, typeof squadStore, typeof heldStore], LookId>(
	[pickStore, squadStore, heldStore],
	([pick, squad, held], set) => {
		if (!held) {
			// The squad may be cached by an older version: its look is checked like a fresh one.
			set(preview ?? pick ?? knownLook(squad?.config.look) ?? DEFAULT_LOOK);
		}
	},
	DEFAULT_LOOK
);

lookStore.subscribe((look) => setAnalyticsContext({ look }));

/** This device's own choice, from the picker or the offer. */
export const setLook = ({ to, source }: { to: LookId; source: LookChangeSource }) => {
	const from = get(lookStore);
	writeLocal(LOOK_STORAGE_KEY.pick, to);
	pickStore.set(to);

	if (from !== to) {
		track('look_changed', { from, to, source });
	}
};

/** Holds the look still until the returned release runs (the block's end). */
export const holdLook = (): (() => void) => {
	heldStore.set(true);

	return () => heldStore.set(false);
};

/** Whether "Ti piace così?" is open. */
export const lookOfferStore = writable(false);

/** Asks once per device, after a first use, whether to keep the look or try another. */
export const offerLooks = () => {
	if (readLocal<boolean>(LOOK_STORAGE_KEY.offered) === true) {
		return;
	}

	writeLocal(LOOK_STORAGE_KEY.offered, true);
	lookOfferStore.set(true);
	track('look_offer_shown', {});
};

/** The answer to the offer: the look on screen to keep it, another to switch. */
export const answerLookOffer = (to: LookId) => {
	const kept = to === get(lookStore);
	track('look_offer_answered', { kept, to });

	// Keeping it saves no pick, so the device still follows the squad's start if the coach changes it.
	if (!kept) {
		setLook({ to, source: 'offer' });
	}

	lookOfferStore.set(false);
};
