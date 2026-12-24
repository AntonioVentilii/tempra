<script lang="ts">
	import { COACH_VIEWS } from '#lib/components/looks/coach.js';
	import { DEFAULT_SQUAD_CONFIG } from '#lib/constants/config.constants.js';
	import { actionRunner } from '#lib/components/ui/runner.svelte.js';
	import {
		admitWaiting,
		cancelHandleInvite,
		declineWaiting,
		getMyAthletes,
		inviteByHandle,
		removeAvulso
	} from '#lib/services/coaching.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type { MyAthletes, SquadPerson } from '#lib/types/config.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { handleInviteText, memberName } from '#lib/utils/invite.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { onMount } from 'svelte';
	import AthleteProgramPanel from './AthleteProgramPanel.svelte';

	/*
	 * The signed-in coach's athletes outside any squad, beside their squads: inviting by handle, the
	 * avulso athletes and those waiting for a seat. It reads and acts on its own, so the coach page
	 * stays within its size.
	 */
	const { myAthletes: MyAthletesView } = $derived(COACH_VIEWS);

	let athletes = $state<MyAthletes | undefined>(undefined);
	// The athlete whose program is open, if any, as long as the coach still trains them.
	let programId = $state<string | undefined>(undefined);
	const programOf = $derived(athletes?.avulso.find(({ user_id }) => user_id === programId));

	const load = async () => {
		athletes = await getMyAthletes();
	};

	const runner = actionRunner(load);

	const invite = (handle: string) =>
		void runner.run(async () => {
			const outcome = await inviteByHandle({ handle });
			toast(handleInviteText({ outcome, handle, locale: $localeStore }));
		});

	// The seat frees up and the results stay the athlete's: the browser's confirm says so.
	const remove = (person: SquadPerson) => {
		const name = memberName({ name: person.name, locale: $localeStore });

		if (
			!window.confirm(
				t({ locale: $localeStore, key: 'coach.athletes.remove.confirm', values: { name } })
			)
		) {
			return;
		}

		void runner.run(async () => {
			await removeAvulso({ userId: person.user_id });
			toast(t({ locale: $localeStore, key: 'coach.athletes.removed', values: { name } }));
		});
	};

	onMount(() => {
		void runner.reload();
	});
</script>

{#if nonNullish(athletes)}
	<MyAthletesView
		{athletes}
		busy={runner.busy}
		onInviteHandle={invite}
		onCancelInvite={({ user_id }) => void runner.run(() => cancelHandleInvite({ userId: user_id }))}
		onAccept={({ user_id }) => void runner.run(() => admitWaiting({ userId: user_id }))}
		onDecline={({ user_id }) => void runner.run(() => declineWaiting({ userId: user_id }))}
		onRemove={remove}
		onProgram={({ user_id }) => (programId = user_id)}
	/>
{/if}
{#if nonNullish(programOf)}
	<!-- Keyed on the person: the panel reads a program once, so another athlete needs a panel of their own. -->
	{#key programOf.user_id}
		<AthleteProgramPanel
			person={programOf}
			base={DEFAULT_SQUAD_CONFIG}
			onClose={() => (programId = undefined)}
		/>
	{/key}
{/if}
