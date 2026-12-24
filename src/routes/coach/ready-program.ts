import { localeStore } from '#lib/stores/locale.store.js';
import { toast } from '#lib/stores/toast.store.js';
import type { SquadConfig } from '#lib/types/config.js';
import { t } from '#lib/utils/i18n.utils.js';
import { get } from 'svelte/store';

/**
 * What a form holds, ready to be saved for the squad or for one athlete: the message without the
 * spaces around it, which would show as a message or differ from the squad's. With no game there is
 * no program: it says so and answers `undefined`.
 */
export const readyProgram = (draft: SquadConfig): SquadConfig | undefined => {
	if (draft.games.length === 0) {
		toast(t({ locale: get(localeStore), key: 'coach.games.min' }));

		return undefined;
	}

	return { ...draft, message: draft.message.trim() };
};
