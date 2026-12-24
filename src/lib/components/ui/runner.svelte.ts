import { localeStore } from '#lib/stores/locale.store.js';
import { toast } from '#lib/stores/toast.store.js';
import { t } from '#lib/utils/i18n.utils.js';
import { untilRead } from '#lib/utils/retry.utils.js';
import { get } from 'svelte/store';

/**
 * One action at a time for a panel that acts on its own: `busy` while one runs, then `after` (the
 * panel read again), and a failure said with the generic toast; `reload` reads the panel on its own,
 * until it works, and answers how to stop.
 * A list passes `alsoAfterFailure`: what it shows may be gone already, which is why the action
 * failed. A form does not, or it would lose what was typed. Call it while the component initialises.
 */
export const actionRunner = (
	after: () => Promise<void>,
	{ alsoAfterFailure = false }: { alsoAfterFailure?: boolean } = {}
): {
	readonly busy: boolean;
	run: (action: () => Promise<void>) => Promise<void>;
	reload: () => () => void;
} => {
	let busy = $state(false);

	const fail = () => toast(t({ locale: get(localeStore), key: 'account.error.generic' }));

	return {
		get busy() {
			return busy;
		},
		run: async (action) => {
			busy = true;

			try {
				await action();
				await after();
			} catch {
				fail();

				if (alsoAfterFailure) {
					// Said once already.
					await after().catch(() => undefined);
				}
			} finally {
				busy = false;
			}
		},
		reload: () => untilRead({ read: after, onFailure: fail })
	};
};
