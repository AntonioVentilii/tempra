<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { COACH_VIEWS } from '#lib/components/looks/coach.js';
	import {
		DEFAULT_SQUAD_CONFIG,
		RESULTS_POLL_MS,
		SQUAD_CODE_LENGTH
	} from '#lib/constants/config.constants.js';
	import { track } from '#lib/services/analytics.service.js';
	import { joinSquadChannel, type SquadChannel } from '#lib/services/realtime.service.js';
	import {
		createSquad,
		deleteAthleteResults,
		deleteSquad,
		getSquad,
		listAthleteTotals,
		listResults,
		updateSquadConfig
	} from '#lib/services/squad.service.js';
	import { clearCoachSession, coachStore, setCoachSession } from '#lib/stores/coach.store.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { offerLooks } from '#lib/stores/look.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type { SquadConfig } from '#lib/types/config.js';
	import type { SquadPresence } from '#lib/types/presence.js';
	import type { AthleteTotals, RemoteResult } from '#lib/types/result.js';
	import { publishedConfigOf } from '#lib/utils/analytics.utils.js';
	import { deviceId } from '#lib/utils/device.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import { buildRoster } from '#lib/utils/roster.utils.js';
	import { onMount, tick } from 'svelte';

	const HISTORY_LIMIT = 1000;
	const RECENT_LIMIT = 15;

	let busy = $state(false);
	let config = $state<SquadConfig>(DEFAULT_SQUAD_CONFIG);
	let updatedAt = $state<string | undefined>(undefined);
	let results = $state<RemoteResult[]>([]);
	let totals = $state<AthleteTotals[]>([]);
	let presences = $state<SquadPresence[]>([]);
	let realtimeLive = $state(false);
	let selected = $state<string | undefined>(undefined);
	let channel: SquadChannel | undefined;
	// Bumped whenever the data on screen changes hands, so a load already in flight cannot restore it.
	let loadGeneration = 0;

	const session = $derived($coachStore);
	const roster = $derived(buildRoster({ results, presences, totals }));
	const selectedResults = $derived(
		nonNullish(selected) ? results.filter((r) => r.athlete === selected) : []
	);

	const {
		coachStart: CoachStart,
		squadCard: SquadCard,
		roster: Roster,
		athleteHistory: AthleteHistory,
		configForm: ConfigForm,
		resultsTable: ResultsTable,
		squadDelete: SquadDelete
	} = $derived(COACH_VIEWS);

	const create = async (typed: string) => {
		const name = typed.trim();

		if (name.length === 0) {
			return;
		}

		busy = true;

		try {
			setCoachSession(await createSquad({ name }));
			track('squad_created', {});
		} catch {
			toast(t({ locale: $localeStore, key: 'coach.create.error' }));
		} finally {
			busy = false;
		}
	};

	const restore = async ({ code: typedCode, key: typedKey }: { code: string; key: string }) => {
		const code = typedCode.trim().toUpperCase();
		const key = typedKey.trim();

		if (code.length !== SQUAD_CODE_LENGTH || key.length === 0) {
			return;
		}

		busy = true;

		try {
			const squad = await getSquad({ code });

			if (isNullish(squad)) {
				toast(t({ locale: $localeStore, key: 'join.error.notfound' }));

				return;
			}

			setCoachSession({ code: squad.code, name: squad.name, coach_key: key });
			track('squad_restored', {});
		} catch {
			toast(t({ locale: $localeStore, key: 'join.error.offline' }));
		} finally {
			busy = false;
		}
	};

	const load = async () => {
		if (isNullish(session)) {
			return;
		}

		const generation = loadGeneration;

		try {
			const [squad, rows] = await Promise.all([
				getSquad({ code: session.code }),
				listResults({ session, limit: HISTORY_LIMIT })
			]);
			// The totals read every result the squad ever had: asked again only when a result came or went.
			const changed = rows[0]?.id !== results[0]?.id || rows.length !== results.length;
			const sums = changed ? await listAthleteTotals({ session }) : totals;

			if (generation !== loadGeneration) {
				return;
			}

			if (nonNullish(squad)) {
				config = squad.config;
				updatedAt = squad.updated_at;
			}

			results = rows;
			totals = sums;
		} catch {
			// Transient network error: the poll retries.
		}
	};

	const publish = async (draft: SquadConfig) => {
		if (isNullish(session)) {
			return;
		}

		if (draft.games.length === 0) {
			toast(t({ locale: $localeStore, key: 'coach.games.min' }));

			return;
		}

		busy = true;

		try {
			const saved = await updateSquadConfig({
				session,
				config: { ...draft, message: draft.message.trim() }
			});
			track('config_published', publishedConfigOf({ before: config, after: saved.config }));

			if (saved.config.look !== config.look) {
				track('squad_look_default_set', { to: saved.config.look });
			}
			config = saved.config;
			updatedAt = saved.updated_at;
			toast(t({ locale: $localeStore, key: 'coach.published' }));
		} catch {
			toast(t({ locale: $localeStore, key: 'coach.publish.error' }));
		} finally {
			busy = false;
		}
	};

	// Erasure on request: irreversible, so the browser's own confirm guards both.
	const removeAthlete = async (athlete: string) => {
		if (
			isNullish(session) ||
			!window.confirm(
				t({ locale: $localeStore, key: 'coach.athlete.delete.confirm', values: { name: athlete } })
			)
		) {
			return;
		}

		busy = true;

		try {
			await deleteAthleteResults({ session, athlete });
			track('athlete_results_deleted', {});
			loadGeneration += 1;
			results = results.filter((r) => r.athlete !== athlete);
			totals = totals.filter((row) => row.athlete !== athlete);
			selected = undefined;
			toast(t({ locale: $localeStore, key: 'coach.athlete.deleted', values: { name: athlete } }));
		} catch {
			toast(t({ locale: $localeStore, key: 'coach.delete.error' }));
		} finally {
			busy = false;
		}
	};

	const removeSquad = async () => {
		if (
			isNullish(session) ||
			!window.confirm(t({ locale: $localeStore, key: 'coach.squad.delete.confirm' }))
		) {
			return;
		}

		busy = true;

		try {
			await deleteSquad({ session });
			// Tracked before the session goes: the event carries the squad code.
			track('squad_deleted', {});
			loadGeneration += 1;
			clearCoachSession();
			results = [];
			totals = [];
			selected = undefined;
			toast(t({ locale: $localeStore, key: 'coach.squad.deleted' }));
		} catch {
			toast(t({ locale: $localeStore, key: 'coach.delete.error' }));
		} finally {
			busy = false;
		}
	};

	const selectAthlete = (name: string) => {
		selected = selected === name ? undefined : name;

		if (nonNullish(selected)) {
			track('athlete_history_opened', {});
		}
	};

	const copyLink = async ({ path, done }: { path: string; done: I18nKey }) => {
		const text = `${page.url.origin}${path}`;
		const message = t({ locale: $localeStore, key: done });

		try {
			await navigator.clipboard.writeText(text);
			toast(message);
		} catch {
			window.prompt(message, text);
		}
	};

	// Coach link: /coach?code=XXXXXX&key=… restores the session on a new device.
	onMount(() => {
		const code = page.url.searchParams.get('code');
		const key = page.url.searchParams.get('key');

		// The key is a password: keep it out of the address bar, history and screenshots.
		// replaceState needs the router, which starts right after this first mount.
		if (nonNullish(key)) {
			void tick().then(() => replaceState(page.url.pathname, {}));
		}

		if (nonNullish(code) && nonNullish(key) && isNullish(session)) {
			void restore({ code, key });
		}
	});

	// The first visit with a squad is the coach's first use: the moment to offer the looks.
	$effect(() => {
		if (nonNullish(session)) {
			offerLooks();
		}
	});

	// Presence and the result signal make the roster live; the poll is the safety net.
	$effect(() => {
		if (isNullish(session)) {
			return;
		}

		const { code, name } = session;
		void load();
		channel = joinSquadChannel({
			code,
			presenceKey: `coach:${deviceId()}`,
			onResultAdded: () => void load(),
			onPresence: (list) => (presences = list),
			onStatus: (live) => {
				realtimeLive = live;

				if (live) {
					void channel?.track({
						role: 'coach',
						name,
						status: 'idle',
						since: new Date().toISOString()
					});
				}
			}
		});
		const poll = setInterval(() => void load(), RESULTS_POLL_MS);

		return () => {
			channel?.leave();
			channel = undefined;
			clearInterval(poll);
			presences = [];
			realtimeLive = false;
		};
	});
</script>

{#if isNullish(session)}
	<CoachStart
		{busy}
		onCreate={(name) => void create(name)}
		onRestore={(typed) => void restore(typed)}
	/>
{:else}
	<SquadCard
		{session}
		{realtimeLive}
		{updatedAt}
		onCopyAthleteLink={() =>
			void copyLink({
				path: `/athlete?code=${session.code}`,
				done: 'coach.link.athletes.copied'
			})}
		onCopyCoachLink={() =>
			void copyLink({
				path: `/coach?code=${session.code}&key=${session.coach_key}`,
				done: 'coach.link.copied'
			})}
		onLeave={clearCoachSession}
	/>

	<Roster {roster} {selected} onSelect={selectAthlete} />

	{#if nonNullish(selected)}
		<AthleteHistory
			name={selected}
			results={selectedResults}
			onClose={() => (selected = undefined)}
			onDelete={() => void removeAthlete(selected ?? '')}
		/>
	{/if}

	{#key updatedAt}
		<ConfigForm {config} {busy} onPublish={(next) => void publish(next)} />
	{/key}

	<ResultsTable results={results.slice(0, RECENT_LIMIT)} onRefresh={() => void load()} />

	<SquadDelete {busy} onDelete={() => void removeSquad()} />
{/if}
