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
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import { onMount } from 'svelte';
	import { readyProgram } from './ready-program.js';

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

	// What was read, with the program it differs from as it was then: a publish while the panel is
	// open must not turn the fields it changed into the athlete's own.
	let read = $state<{ base: SquadConfig; overrides: Partial<SquadConfig> } | undefined>(undefined);

	const load = async () => {
		const start = base;

		try {
			read = {
				base: start,
				overrides: await getAthleteProgram({ session, userId: person.user_id })
			};
		} catch (error) {
			// Nothing to show yet: the panel closes, so it can be opened again.
			if (isNullish(read)) {
				onClose();
			}

			throw error;
		}
	};

	const runner = actionRunner(load);

	const save = (program: Partial<SquadConfig>) =>
		void runner.run(async () => {
			await setAthleteProgram({ session, userId: person.user_id, program });
			toast(t({ locale: $localeStore, key: 'coach.program.saved', values: { name } }));
		});

	onMount(() => void runner.reload());
</script>

{#if nonNullish(read)}
	{@const { base: start, overrides } = read}
	<!-- Keyed on what is stored, so a save remounts the form from it. -->
	{#key read}
		<AthleteProgramView
			{name}
			inSquad={nonNullish(session)}
			config={{ ...start, ...overrides }}
			busy={runner.busy}
			onSave={(draft) => {
				const program = readyProgram(draft);

				if (nonNullish(program)) {
					save(programOverrides({ base: start, program }));
				}
			}}
			onReset={() => save({})}
			{onClose}
		/>
	{/key}
{/if}
