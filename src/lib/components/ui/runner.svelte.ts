import { localeStore } from '#lib/stores/locale.store.js';
import { toast } from '#lib/stores/toast.store.js';
import { t } from '#lib/utils/i18n.utils.js';
import { untilRead } from '#lib/utils/retry.utils.js';
import { get } from 'svelte/store';

interface Runner {
	readonly busy: boolean;
	run: (action: () => Promise<void>) => Promise<void>;
	reload: () => () => void;
}

const fail = () => toast(t({ locale: get(localeStore), key: 'account.error.generic' }));

// `busy` while an action runs, then what comes after it or after its failure, which is said.
const runnerOf = ({
	after,
	afterFailure
}: {
	after: () => Promise<void>;
	afterFailure: () => Promise<void>;
}): Runner => {
	let busy = $state(false);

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
				await afterFailure();
			} finally {
				busy = false;
			}
		},
		reload: () => untilRead({ read: after, onFailure: fail })
	};
};

/**
 * One action at a time for a list that acts on its own: `busy` while one runs, then the list read
 * again, after a failure too (said with the generic toast), since what it shows may be gone already.
 * `reload` reads the list on its own, until it works, and answers how to stop. Call it while the
 * component initialises.
 */
export const listRunner = (load: () => Promise<void>): Runner =>
	// A read that fails there is not said a second time.
	runnerOf({ after: load, afterFailure: () => load().catch(() => undefined) });

/** The same for a form, which a failure leaves as it is: read again, it would lose what was typed. */
export const formRunner = (load: () => Promise<void>): Runner =>
	runnerOf({ after: load, afterFailure: () => Promise.resolve() });
