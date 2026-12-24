<script lang="ts">
	import { actionRunner } from '#lib/components/ui/runner.svelte.js';
	import { ACCOUNT_VIEWS } from '#lib/components/looks/account.js';
	import {
		answerInvite,
		leaveCoach,
		listMyCoach,
		listMyInvites,
		shareHistory,
		stopWaiting
	} from '#lib/services/coaching.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type { MyCoach, MyInvite } from '#lib/types/config.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { memberName } from '#lib/utils/invite.utils.js';
	import { onMount } from 'svelte';

	/*
	 * The signed-in athlete's coach and invites on their profile: whether the coach sees their
	 * earlier results, leaving (nobody's permission needed) and answering an invite by handle. It
	 * reads and acts on its own, so the account page stays within its size.
	 */
	const { coach: CoachView, invites: InvitesView } = $derived(ACCOUNT_VIEWS);

	let coaches = $state<MyCoach[]>([]);
	let invites = $state<MyInvite[]>([]);

	const load = async () => {
		[coaches, invites] = await Promise.all([listMyCoach(), listMyInvites()]);
	};

	const runner = actionRunner(load, { alsoAfterFailure: true });

	const leave = (coach: string) => {
		if (
			!window.confirm(
				t({ locale: $localeStore, key: 'account.coach.leave.confirm', values: { coach } })
			)
		) {
			return;
		}

		void runner.run(async () => {
			await leaveCoach();
			toast(t({ locale: $localeStore, key: 'account.coach.left', values: { coach } }));
		});
	};

	// Accepted with an answer about earlier results (in, or waiting for a seat), or declined with none.
	const answer = (invite: MyInvite, sharesHistory?: boolean) =>
		void runner.run(async () => {
			const status = await answerInvite({ id: invite.id, sharesHistory });
			const coach = memberName({ name: invite.coach, locale: $localeStore });

			if (status === 'member') {
				toast(t({ locale: $localeStore, key: 'account.invites.joined', values: { coach } }));
			} else if (status === 'waiting') {
				toast(t({ locale: $localeStore, key: 'invite.waiting' }));
			}
		});

	onMount(() => {
		void runner.reload();
	});
</script>

<InvitesView {invites} busy={runner.busy} onAnswer={answer} />
<CoachView
	{coaches}
	busy={runner.busy}
	onShare={(share) => void runner.run(() => shareHistory({ share }))}
	onLeave={leave}
	onStopWaiting={(coach) =>
		void runner.run(async () => {
			await stopWaiting();
			toast(t({ locale: $localeStore, key: 'account.coach.stopped', values: { coach } }));
		})}
/>
