<script lang="ts">
	import { ACCOUNT_VIEWS } from '#lib/components/looks/account.js';
	import {
		leaveCoach,
		listMyCoach,
		shareHistory,
		stopWaiting
	} from '#lib/services/squad.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type { MyCoach } from '#lib/types/config.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { onMount } from 'svelte';

	/*
	 * The signed-in athlete's coach on their profile: whether the coach sees their earlier results,
	 * and leaving, which needs nobody's permission. It reads and acts on its own, so the account page
	 * stays within its size.
	 */
	const { coach: CoachView } = $derived(ACCOUNT_VIEWS);

	let coaches = $state<MyCoach[]>([]);
	let busy = $state(false);

	const fail = () => toast(t({ locale: $localeStore, key: 'account.error.generic' }));

	const load = async () => {
		coaches = await listMyCoach();
	};

	// One action at a time, then the coach read again; a failure says so.
	const run = async (action: () => Promise<void>) => {
		busy = true;

		try {
			await action();
			await load();
		} catch {
			fail();
		} finally {
			busy = false;
		}
	};

	const leave = (coach: string) => {
		if (
			!window.confirm(
				t({ locale: $localeStore, key: 'account.coach.leave.confirm', values: { coach } })
			)
		) {
			return;
		}

		void run(async () => {
			await leaveCoach();
			toast(t({ locale: $localeStore, key: 'account.coach.left', values: { coach } }));
		});
	};

	onMount(() => {
		load().catch(fail);
	});
</script>

<CoachView
	{coaches}
	{busy}
	onShare={(share) => void run(() => shareHistory({ share }))}
	onLeave={leave}
	onStopWaiting={(coach) =>
		void run(async () => {
			await stopWaiting();
			toast(t({ locale: $localeStore, key: 'account.coach.stopped', values: { coach } }));
		})}
/>
