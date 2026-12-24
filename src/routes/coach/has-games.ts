import { localeStore } from '#lib/stores/locale.store.js';
import { toast } from '#lib/stores/toast.store.js';
import type { SquadConfig } from '#lib/types/config.js';
import { t } from '#lib/utils/i18n.utils.js';
import { get } from 'svelte/store';

/** A program needs a game, the squad's and an athlete's own: with none it is not saved, and says so. */
export const hasGames = ({ games }: SquadConfig): boolean => {
	if (games.length === 0) {
		toast(t({ locale: get(localeStore), key: 'coach.games.min' }));

		return false;
	}

	return true;
};
