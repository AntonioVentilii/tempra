<script lang="ts">
	import { COACH_VIEWS } from '#lib/components/looks/coach.js';
	import {
		acceptJoinRequest,
		createSquadInvite,
		declineJoinRequest,
		removeSquadMember,
		revokeSquadInvite
	} from '#lib/services/squad.service.js';
	import { cancelHandleInvite, inviteByHandle } from '#lib/services/coaching.service.js';
	import AthleteProgramPanel from './AthleteProgramPanel.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { copyText, toast } from '#lib/stores/toast.store.js';
	import type {
		CoachSession,
		SquadConfig,
		SquadMember,
		SquadPeople,
		SquadRole
	} from '#lib/types/config.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { handleInviteText, inviteLinks, memberName } from '#lib/utils/invite.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	/*
	 * The actions on who is in the coach's squad: its links, its members and who asks to join. The
	 * coach page reads the people with the rest of the squad and hands over its one-action-at-a-time
	 * helpers; this keeps the page within its size.
	 */
	interface Props {
		session: CoachSession;
		people: SquadPeople;
		busy: boolean;
		run: (action: () => Promise<void>, failure: I18nKey) => Promise<void>;
		/** Asks first, then runs the action on the squad still open. */
		erase: (question: string, action: (current: CoachSession) => Promise<void>) => Promise<void>;
		/** Reads the squad again, its people included. */
		onChanged: () => Promise<void>;
		/** The squad's program, where its athletes' own programs start. */
		config: SquadConfig;
	}

	let { session, people, busy, run, erase, onChanged, config }: Props = $props();

	// The athlete whose own program is open, if any, as long as they are in the squad.
	let programId = $state<string | undefined>(undefined);
	const programOf = $derived(
		people.members.find(({ role, user_id }) => role === 'athlete' && user_id === programId)
	);

	const { squadInvites: SquadInvites, squadMembers: SquadMembers } = $derived(COACH_VIEWS);
	const links = $derived(inviteLinks({ origin: location.origin, invites: people.invites }));

	// A change, then the squad read again; a failure is said with its toast.
	const change = (action: () => Promise<void>) =>
		void run(async () => {
			await action();
			await onChanged();
		}, 'account.error.generic');

	const copy = (role: SquadRole) => {
		const text = links[role];

		if (nonNullish(text)) {
			void copyText({ text, done: 'coach.invite.copied' });
		}
	};

	const invite = (handle: string) =>
		void run(async () => {
			const outcome = await inviteByHandle({ session, handle });
			toast(handleInviteText({ outcome, handle, locale: $localeStore }));
			await onChanged();
		}, 'account.error.generic');

	// The seat frees up and the results stay: the browser's confirm says so.
	const remove = (member: SquadMember) => {
		const name = memberName({ name: member.name, locale: $localeStore });

		void erase(
			t({ locale: $localeStore, key: 'coach.members.remove.confirm', values: { name } }),
			async (current) => {
				await removeSquadMember({ session: current, userId: member.user_id });
				toast(t({ locale: $localeStore, key: 'coach.members.removed', values: { name } }));
				await onChanged();
			}
		);
	};
</script>

<SquadInvites
	{links}
	invitable={people.invitable}
	handleInvites={people.handle_invites}
	onInviteHandle={invite}
	onCancelInvite={({ user_id }) => change(() => cancelHandleInvite({ session, userId: user_id }))}
	{busy}
	onCreate={(role) => change(() => createSquadInvite({ session, role }))}
	onCopy={copy}
	onRevoke={(role) => change(() => revokeSquadInvite({ session, role }))}
/>
<!-- With no owner nobody joins as an athlete with an account: there is a list only once a coach is in. -->
{#if people.invitable.includes('athlete') || people.members.length > 0}
	<SquadMembers
		{people}
		{busy}
		onAccept={({ user_id }) => change(() => acceptJoinRequest({ session, userId: user_id }))}
		onDecline={({ user_id }) => change(() => declineJoinRequest({ session, userId: user_id }))}
		onRemove={remove}
		onProgram={({ user_id }) => (programId = user_id)}
	/>
{/if}
{#if nonNullish(programOf)}
	<!-- Keyed on the person: the panel reads a program once, so another athlete needs a panel of their own. -->
	{#key programOf.user_id}
		<AthleteProgramPanel
			{session}
			person={programOf}
			base={config}
			onClose={() => (programId = undefined)}
		/>
	{/key}
{/if}
