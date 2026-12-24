<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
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
		createMySquad,
		createSquad,
		deleteAthleteResults,
		deleteSquad,
		getSquad,
		getSquadPeople,
		listAthleteTotals,
		listResults,
		updateSquadConfig
	} from '#lib/services/squad.service.js';
	import { signInStore } from '#lib/stores/account.store.js';
	import {
		clearCoachSession,
		mySquadsStore,
		openCoachSessionStore,
		openMySquad,
		setCoachSession
	} from '#lib/stores/coach.store.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { offerLooks } from '#lib/stores/look.store.js';
	import { copyText, toast } from '#lib/stores/toast.store.js';
	import type { CoachSession, MySquad, SquadConfig, SquadPeople } from '#lib/types/config.js';
	import type { SquadPresence } from '#lib/types/presence.js';
	import type { AthleteTotals, RemoteResult } from '#lib/types/result.js';
	import { publishedConfigOf } from '#lib/utils/analytics.utils.js';
	import { deviceId } from '#lib/utils/device.utils.js';
	import { signedInUserId } from '#lib/utils/account.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import { athletePath } from '#lib/utils/paths.utils.js';
	import { untilRead } from '#lib/utils/retry.utils.js';
	import { buildRoster } from '#lib/utils/roster.utils.js';
	import { onMount, tick } from 'svelte';
	import MyAthletesPanel from './MyAthletesPanel.svelte';
	import SquadPeoplePanel from './SquadPeoplePanel.svelte';
	import { readyProgram } from './ready-program.js';

	const HISTORY_LIMIT = 1000;
	const RECENT_LIMIT = 15;

	let busy = $state(false);
	let config = $state<SquadConfig>(DEFAULT_SQUAD_CONFIG);
	let updatedAt = $state<string | undefined>(undefined);
	let results = $state<RemoteResult[]>([]);
	let totals = $state<AthleteTotals[]>([]);
	let presences = $state<SquadPresence[]>([]);
	let realtimeLive = $state(false);
	let people = $state<SquadPeople | undefined>(undefined);
	let selected = $state<string | undefined>(undefined);
	let channel: SquadChannel | undefined;
	// Bumped whenever the data on screen changes hands, so a load already in flight cannot restore it.
	let loadGeneration = 0;

	const session = $derived($openCoachSessionStore);
	// Signed in, a new squad is the coach's own and the account opens it; signed out, it has a key.
	const account = $derived(signedInUserId($signInStore));
	const roster = $derived(buildRoster({ results, presences, totals }));
	const selectedResults = $derived(
		nonNullish(selected) ? results.filter((r) => r.athlete === selected) : []
	);

	const {
		coachStart: CoachStart,
		mySquads: MySquads,
		squadCard: SquadCard,
		roster: Roster,
		athleteHistory: AthleteHistory,
		configForm: ConfigForm,
		resultsTable: ResultsTable,
		squadDelete: SquadDelete
	} = $derived(COACH_VIEWS);

	// One action at a time; a failure is said with its toast.
	const run = (action: () => Promise<void>, failure: I18nKey) => {
		busy = true;

		return action()
			.catch(() => toast(t({ locale: $localeStore, key: failure })))
			.finally(() => (busy = false));
	};

	const create = async (typed: string) => {
		const name = typed.trim();

		if (name.length === 0) {
			return;
		}

		await run(async () => {
			setCoachSession(
				isNullish(account)
					? await createSquad({ name })
					: { ...(await createMySquad({ name })), account }
			);
			track('squad_created', {});
		}, 'coach.create.error');
	};

	const openWithKey = async ({ code: typedCode, key: typedKey }: { code: string; key: string }) => {
		const code = typedCode.trim().toUpperCase();
		const key = typedKey.trim();

		if (code.length !== SQUAD_CODE_LENGTH || key.length === 0) {
			return;
		}

		const squad = await getSquad({ code });

		// Another squad was opened while this one was being read: that is the one the coach wants. The
		// store itself, since `session` stands still once the page is left.
		if (nonNullish($openCoachSessionStore)) {
			return;
		}

		if (isNullish(squad)) {
			toast(t({ locale: $localeStore, key: 'join.error.notfound' }));

			return;
		}

		setCoachSession({ code: squad.code, name: squad.name, coach_key: key });
		track('squad_restored', {});
	};

	const openSquad = (squad: MySquad) => void goto(openMySquad({ squad, account }));

	const load = async () => {
		if (isNullish(session)) {
			return;
		}

		const generation = loadGeneration;

		try {
			const [squad, rows, sums, inSquad] = await Promise.all([
				getSquad({ code: session.code }),
				listResults({ session, limit: HISTORY_LIMIT }),
				listAthleteTotals({ session }),
				getSquadPeople({ session })
			]);

			if (generation !== loadGeneration) {
				return;
			}

			if (nonNullish(squad)) {
				config = squad.config;
				updatedAt = squad.updated_at;
			}

			results = rows;
			totals = sums;
			people = inSquad;
		} catch {
			// Transient network error: the poll retries.
		}
	};

	const publish = async (draft: SquadConfig) => {
		const program = readyProgram(draft);

		if (isNullish(session) || isNullish(program)) {
			return;
		}

		await run(async () => {
			const saved = await updateSquadConfig({ session, config: program });
			track('config_published', publishedConfigOf({ before: config, after: saved.config }));

			if (saved.config.look !== config.look) {
				track('squad_look_default_set', { to: saved.config.look });
			}
			config = saved.config;
			updatedAt = saved.updated_at;
			toast(t({ locale: $localeStore, key: 'coach.published' }));
		}, 'coach.publish.error');
	};

	// Erasure on request: irreversible, so the browser's own confirm guards both.
	const erase = async (question: string, action: (current: CoachSession) => Promise<void>) => {
		if (isNullish(session) || !window.confirm(question)) {
			return;
		}

		const current = session;
		await run(() => action(current), 'coach.delete.error');
	};

	const removeAthlete = (athlete: string) =>
		erase(
			t({ locale: $localeStore, key: 'coach.athlete.delete.confirm', values: { name: athlete } }),
			async (current) => {
				await deleteAthleteResults({ session: current, athlete });
				track('athlete_results_deleted', {});
				loadGeneration += 1;
				results = results.filter((r) => r.athlete !== athlete);
				totals = totals.filter((row) => row.athlete !== athlete);
				selected = undefined;
				toast(t({ locale: $localeStore, key: 'coach.athlete.deleted', values: { name: athlete } }));
			}
		);

	const removeSquad = () =>
		erase(t({ locale: $localeStore, key: 'coach.squad.delete.confirm' }), async (current) => {
			await deleteSquad({ session: current });
			// Tracked before the session goes: the event carries the squad code.
			track('squad_deleted', {});
			clearCoachSession();
			toast(t({ locale: $localeStore, key: 'coach.squad.deleted' }));
		});

	const selectAthlete = (name: string) => {
		selected = selected === name ? undefined : name;

		if (nonNullish(selected)) {
			track('athlete_history_opened', {});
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

		if (isNullish(code) || isNullish(key) || nonNullish(session)) {
			return;
		}

		// The address no longer has the link, so nothing but this read can still open it.
		return untilRead({
			read: () => openWithKey({ code, key }),
			onFailure: () => toast(t({ locale: $localeStore, key: 'join.error.offline' }))
		});
	});

	// The first visit with a squad is the coach's first use: the moment to offer the looks.
	$effect(() => {
		if (nonNullish($openCoachSessionStore)) {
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
			// The squad changes hands (left, deleted, another opened, its account gone): nothing of
			// it stays on screen, and a load already in flight can no longer restore it.
			loadGeneration += 1;
			results = [];
			totals = [];
			people = undefined;
			selected = undefined;
			config = DEFAULT_SQUAD_CONFIG;
			updatedAt = undefined;
		};
	});
</script>

{#if isNullish(session)}
	{#if nonNullish(account)}
		<MySquads squads={$mySquadsStore} onOpen={openSquad} />
		<MyAthletesPanel />
	{/if}
	<!-- While the sign-in is still read, whose a new squad would be is not known: it waits. -->
	<CoachStart
		busy={busy || $signInStore.status === 'unknown'}
		onCreate={(name) => void create(name)}
		onRestore={(typed) => void run(() => openWithKey(typed), 'join.error.offline')}
	/>
{:else}
	<SquadCard
		{session}
		{realtimeLive}
		{updatedAt}
		onCopyAthleteLink={() =>
			void copyText({
				text: `${page.url.origin}${athletePath(session.code)}`,
				done: 'coach.link.athletes.copied'
			})}
		onCopyCoachLink={isNullish(session.coach_key)
			? undefined
			: () =>
					void copyText({
						text: `${page.url.origin}/coach?code=${session.code}&key=${session.coach_key}`,
						done: 'coach.link.copied'
					})}
		onLeave={clearCoachSession}
	/>

	{#if nonNullish(people)}
		<SquadPeoplePanel {session} {people} {busy} {run} {erase} onChanged={load} {config} />
	{/if}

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

	<!-- Only the owner deletes the squad (or its key, for a squad without owner). -->
	{#if people?.owner}
		<SquadDelete {busy} onDelete={() => void removeSquad()} />
	{/if}
{/if}
