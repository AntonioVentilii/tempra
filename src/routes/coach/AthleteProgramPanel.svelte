<script lang="ts">
	import { COACH_VIEWS } from '#lib/components/looks/coach.js';
	import { actionRunner } from '#lib/components/ui/runner.svelte.js';
	import { getAthleteProgram, setAthleteProgram } from '#lib/services/coaching.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type { CoachSession, SquadConfig, SquadPerson } from '#lib/types/config.js';
	import { programOverrides } from '#lib/utils/config.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { memberName } from '#lib/utils/invite.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { onMount } from 'svelte';

	/*
	 * One athlete's program, opened from a squad's members (with its session and the squad's program)
	 * or from the coach's athletes outside any squad (with none, and the default program). Only the
	 * fields that differ are stored, so the others keep following where the program starts.
	 */
	interface Props {
		session?: CoachSession;
		person: SquadPerson;
		/** Where the athlete's program starts: the squad's, or the default. */
		base: SquadConfig;
		onClose: () => void;
	}

	let { session, person, base, onClose }: Props = $props();

	const { athleteProgram: AthleteProgramView } = $derived(COACH_VIEWS);
	const name = $derived(memberName({ name: person.name, locale: $localeStore }));

	let overrides = $state<Partial<SquadConfig> | undefined>(undefined);

	const load = async () => {
		overrides = await getAthleteProgram({ session, userId: person.user_id });
	};

	const runner = actionRunner(load);

	const save = (program: Partial<SquadConfig>) =>
		void runner.run(async () => {
			await setAthleteProgram({ session, userId: person.user_id, program });
			toast(t({ locale: $localeStore, key: 'coach.program.saved', values: { name } }));
		});

	onMount(() => void runner.reload());
</script>

{#if nonNullish(overrides)}
	<!-- Keyed on what is stored, so a save remounts the form from it. -->
	{#key overrides}
		<AthleteProgramView
			{name}
			inSquad={nonNullish(session)}
			config={{ ...base, ...overrides }}
			busy={runner.busy}
			onSave={(program) =>
				program.games.length === 0
					? toast(t({ locale: $localeStore, key: 'coach.games.min' }))
					: save(programOverrides({ base, program }))}
			onReset={() => save({})}
			{onClose}
		/>
	{/key}
{/if}
