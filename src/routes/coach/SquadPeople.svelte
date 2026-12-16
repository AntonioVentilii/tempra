<script lang="ts">
	import { COACH_VIEWS } from '#lib/components/looks/coach.js';
	import { RESULTS_POLL_MS } from '#lib/constants/config.constants.js';
	import {
		acceptJoinRequest,
		createSquadInvite,
		declineJoinRequest,
		getSquadPeople,
		removeSquadMember,
		revokeSquadInvite
	} from '#lib/services/squad.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { copyLink, toast } from '#lib/stores/toast.store.js';
	import type {
		CoachSession,
		JoinRequest,
		SquadMember,
		SquadPeople,
		SquadRole
	} from '#lib/types/config.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { inviteLinks, invitePath } from '#lib/utils/invite.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { onMount } from 'svelte';

	/*
	 * The wiring of who is in the coach's squad: its links, its members and who asks to join. The
	 * coach page mounts it once per squad; it reads the people with the page's pace and again after
	 * every change.
	 */
	interface Props {
		session: CoachSession;
		/** Whether the coach looking owns the squad, once its people are read. */
		owner: boolean;
	}

	let { session, owner = $bindable() }: Props = $props();

	let people = $state<SquadPeople | undefined>(undefined);
	let busy = $state(false);
	let mounted = true;

	const { squadInvites: SquadInvites, squadMembers: SquadMembers } = $derived(COACH_VIEWS);

	const refresh = async () => {
		const fresh = await getSquadPeople({ session });

		// The squad left the screen before the answer: nothing of it lands.
		if (mounted) {
			people = fresh;
			owner = fresh.owner;
		}
	};

	onMount(() => {
		owner = false;
		// A failed read leaves the people as they were: the next one retries.
		const read = () => void refresh().catch(() => undefined);
		read();
		const poll = setInterval(read, RESULTS_POLL_MS);

		return () => {
			mounted = false;
			clearInterval(poll);
		};
	});

	// One change at a time, then the people read again; a failure is said with its toast.
	const change = async (action: () => Promise<void>) => {
		busy = true;

		try {
			await action();
			await refresh();
		} catch {
			toast(t({ locale: $localeStore, key: 'account.error.generic' }));
		} finally {
			busy = false;
		}
	};

	const copy = (role: SquadRole) => {
		const token = people?.invites[role];

		if (nonNullish(token)) {
			void copyLink({ path: invitePath(token), done: 'coach.invite.copied' });
		}
	};

	// The seat frees up and the results stay: the browser's confirm says so.
	const remove = ({ user_id, name: named }: SquadMember) => {
		const name = named ?? t({ locale: $localeStore, key: 'coach.members.unnamed' });
		const question = t({
			locale: $localeStore,
			key: 'coach.members.remove.confirm',
			values: { name }
		});

		if (!window.confirm(question)) {
			return;
		}

		void change(async () => {
			await removeSquadMember({ session, userId: user_id });
			toast(t({ locale: $localeStore, key: 'coach.members.removed', values: { name } }));
		});
	};
</script>

{#if nonNullish(people)}
	<SquadInvites
		links={inviteLinks({ origin: location.origin, invites: people.invites })}
		owner={people.owner}
		{busy}
		onCreate={(role) => void change(() => createSquadInvite({ session, role }))}
		onCopy={copy}
		onRevoke={(role) => void change(() => revokeSquadInvite({ session, role }))}
	/>
	<SquadMembers
		{people}
		{busy}
		onAccept={({ user_id }: JoinRequest) =>
			void change(() => acceptJoinRequest({ session, userId: user_id }))}
		onDecline={({ user_id }: JoinRequest) =>
			void change(() => declineJoinRequest({ session, userId: user_id }))}
		onRemove={remove}
	/>
{/if}
