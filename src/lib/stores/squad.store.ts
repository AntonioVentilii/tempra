import { setAnalyticsContext, track } from '#lib/services/analytics.service.js';
import { getSquad } from '#lib/services/squad.service.js';
import type { Squad } from '#lib/types/config.js';
import { normaliseConfig } from '#lib/utils/config.utils.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { readLocal, removeLocal, writeLocal } from '#lib/utils/storage.utils.js';
import { writable } from 'svelte/store';

const SQUAD_KEY = 'squad';
const NAME_KEY = 'athlete.name';

// The cache may come from another version of the app: its program is checked like a fresh one.
const cachedSquad = (): Squad | undefined => {
	const squad = readLocal<Squad>(SQUAD_KEY);

	return isNullish(squad) ? undefined : { ...squad, config: normaliseConfig(squad.config) };
};

/** The squad this device joined as an athlete, cached so a reload keeps working offline. */
export const squadStore = writable<Squad | undefined>(cachedSquad());

squadStore.subscribe((squad) => setAnalyticsContext({ athleteCode: squad?.code }));

export const setSquad = (squad: Squad) => {
	writeLocal(SQUAD_KEY, squad);
	squadStore.set(squad);
};

export const leaveSquad = () => {
	// Tracked first: the event carries the squad being left.
	track('squad_left', {});
	removeLocal(SQUAD_KEY);
	squadStore.set(undefined);
};

export const athleteNameStore = writable<string>(readLocal<string>(NAME_KEY) ?? '');

export const setAthleteName = (name: string) => {
	writeLocal(NAME_KEY, name);
	athleteNameStore.set(name);
};

/**
 * Into the squad with this code as an athlete under this name, its config kept on this device.
 * Answers false when no squad has the code; a network failure throws.
 */
export const enterSquad = async ({
	code,
	name
}: {
	code: string;
	name: string;
}): Promise<boolean> => {
	const found = await getSquad({ code });

	if (isNullish(found)) {
		return false;
	}

	setAthleteName(name);
	setSquad(found);
	track('squad_joined', {});

	return true;
};
