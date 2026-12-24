<script lang="ts">
	import { COACH_VIEWS } from '#lib/components/looks/coach.js';
	import { track } from '#lib/services/analytics.service.js';
	import { deleteAthleteResults } from '#lib/services/squad.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type { CoachSession } from '#lib/types/config.js';
	import type { AthleteTotals, RemoteResult } from '#lib/types/result.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish } from '#lib/utils/nullish.utils.js';

	/*
	 * One athlete's blocks, opened from the roster, and deleting those the coach may delete: the ones
	 * sent without an account. The page holds the squad's results and drops what went.
	 */
	interface Props {
		name: string;
		/** The squad's results, newest first. */
		results: RemoteResult[];
		/** Every athlete's progress over all the results the coach may see. */
		totals: AthleteTotals[];
		busy: boolean;
		/** Asks first, then runs the action on the squad still open. */
		erase: (question: string, action: (current: CoachSession) => Promise<void>) => Promise<void>;
		onDeleted: (athlete: string) => void;
		onClose: () => void;
	}

	let { name, results, totals, busy, erase, onDeleted, onClose }: Props = $props();

	const { athleteHistory: AthleteHistory } = $derived(COACH_VIEWS);
	const own = $derived(results.filter((r) => r.athlete === name));
	// None among the results read, but counted: they are older, and some may be the coach's to delete.
	const deletable = $derived(
		own.length === 0
			? totals.some((row) => row.athlete === name)
			: own.some((r) => isNullish(r.user_id))
	);

	const remove = () => {
		const athlete = name;

		void erase(
			t({ locale: $localeStore, key: 'coach.athlete.delete.confirm', values: { name: athlete } }),
			async (session) => {
				if ((await deleteAthleteResults({ session, athlete })) === 0) {
					toast(t({ locale: $localeStore, key: 'coach.delete.error' }));

					return;
				}

				track('athlete_results_deleted', {});
				onDeleted(athlete);
				toast(t({ locale: $localeStore, key: 'coach.athlete.deleted', values: { name: athlete } }));
			}
		);
	};
</script>

<AthleteHistory {name} results={own} {busy} {onClose} onDelete={deletable ? remove : undefined} />
