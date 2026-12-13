<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import AthleteHistory from '#lib/components/coach/AthleteHistory.svelte';
	import ConfigForm from '#lib/components/coach/ConfigForm.svelte';
	import ResultsTable from '#lib/components/coach/ResultsTable.svelte';
	import Roster from '#lib/components/coach/Roster.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import {
		DEFAULT_SQUAD_CONFIG,
		RESULTS_POLL_MS,
		SQUAD_CODE_LENGTH
	} from '#lib/constants/config.constants.js';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { track } from '#lib/services/analytics.service.js';
	import { joinSquadChannel, type SquadChannel } from '#lib/services/realtime.service.js';
	import {
		createSquad,
		deleteAthleteResults,
		deleteSquad,
		getSquad,
		listResults,
		updateSquadConfig
	} from '#lib/services/squad.service.js';
	import { clearCoachSession, coachStore, setCoachSession } from '#lib/stores/coach.store.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type { SquadConfig } from '#lib/types/config.js';
	import type { SquadPresence } from '#lib/types/presence.js';
	import type { RemoteResult } from '#lib/types/result.js';
	import { changedConfigKeys } from '#lib/utils/analytics.utils.js';
	import { deviceId } from '#lib/utils/device.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import { buildRoster } from '#lib/utils/roster.utils.js';
	import { formatWhen } from '#lib/utils/time.utils.js';
	import { onMount, tick } from 'svelte';

	const HISTORY_LIMIT = 1000;
	const RECENT_LIMIT = 15;

	let nameInput = $state('');
	let restoreCode = $state('');
	let restoreKey = $state('');
	let busy = $state(false);
	let config = $state<SquadConfig>(DEFAULT_SQUAD_CONFIG);
	let updatedAt = $state<string | undefined>(undefined);
	let results = $state<RemoteResult[]>([]);
	let presences = $state<SquadPresence[]>([]);
	let realtimeLive = $state(false);
	let selected = $state<string | undefined>(undefined);
	let channel: SquadChannel | undefined;
	// Bumped whenever the data on screen changes hands, so a load already in flight cannot restore it.
	let loadGeneration = 0;

	const session = $derived($coachStore);
	const roster = $derived(buildRoster({ results, presences }));
	const selectedResults = $derived(
		nonNullish(selected) ? results.filter((r) => r.athlete === selected) : []
	);

	const siteOrigin = () => page.url.origin;

	const create = async () => {
		const name = nameInput.trim();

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

	const restore = async ({ code, key }: { code: string; key: string }) => {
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

			if (generation !== loadGeneration) {
				return;
			}

			if (nonNullish(squad)) {
				config = squad.config;
				updatedAt = squad.updated_at;
			}

			results = rows;
		} catch {
			// Transient network error: the poll retries.
		}
	};

	const publish = async (next: SquadConfig) => {
		if (isNullish(session)) {
			return;
		}

		busy = true;

		try {
			const saved = await updateSquadConfig({ session, config: next });
			track('config_published', {
				changed: changedConfigKeys({ before: config, after: saved.config }),
				difficulty: saved.config.difficulty,
				block_duration_s: saved.config.block_duration_s,
				games: saved.config.games.length
			});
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

	const copy = async ({ text, done }: { text: string; done: string }) => {
		try {
			await navigator.clipboard.writeText(text);
			toast(done);
		} catch {
			window.prompt(done, text);
		}
	};

	// Coach link: /coach?code=XXXXXX&key=… restores the session on a new device.
	onMount(() => {
		const code = page.url.searchParams.get('code')?.toUpperCase();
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

	// Presence and result broadcasts make the roster live; the poll is the safety net.
	$effect(() => {
		if (isNullish(session)) {
			return;
		}

		const { code, name } = session;
		void load();
		channel = joinSquadChannel({
			code,
			presenceKey: `coach:${deviceId()}`,
			onResult: () => void load(),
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
	<form
		class="card flex flex-col gap-3"
		data-tid="create-squad"
		onsubmit={(e) => {
			e.preventDefault();
			void create();
		}}
	>
		<h2 class="text-2xl font-bold">{t({ locale: $localeStore, key: 'coach.create.title' })}</h2>
		<div>
			<label class="label" for="squad-name">
				{t({ locale: $localeStore, key: 'coach.create.name' })}
			</label>
			<input
				id="squad-name"
				class="input"
				type="text"
				maxlength="60"
				placeholder={t({ locale: $localeStore, key: 'coach.create.name.placeholder' })}
				bind:value={nameInput}
				required
			/>
		</div>
		<button class="btn btn-primary btn-big" type="submit" disabled={busy} data-tid="create-submit">
			{t({ locale: $localeStore, key: 'coach.create.cta' })}
		</button>
	</form>

	<form
		class="card flex flex-col gap-3"
		data-tid="restore-squad"
		onsubmit={(e) => {
			e.preventDefault();
			void restore({ code: restoreCode.trim().toUpperCase(), key: restoreKey.trim() });
		}}
	>
		<h3 class="text-fg-2 text-base font-bold tracking-[.08em]">
			{t({ locale: $localeStore, key: 'coach.restore.title' })}
		</h3>
		<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.restore.text' })}</p>
		<div class="flex flex-wrap gap-2.5">
			<div class="min-w-0 flex-1 basis-32">
				<label class="label" for="restore-code">
					{t({ locale: $localeStore, key: 'join.code' })}
				</label>
				<input
					id="restore-code"
					class="input uppercase"
					type="text"
					maxlength={SQUAD_CODE_LENGTH}
					autocapitalize="characters"
					bind:value={restoreCode}
				/>
			</div>
			<div class="min-w-0 flex-[2] basis-48">
				<label class="label" for="restore-key">
					{t({ locale: $localeStore, key: 'coach.restore.key' })}
				</label>
				<input id="restore-key" class="input" type="password" bind:value={restoreKey} />
			</div>
		</div>
		<button class="btn" type="submit" disabled={busy}>
			{t({ locale: $localeStore, key: 'coach.restore.cta' })}
		</button>
	</form>
{:else}
	<div
		class="card card-accent flex flex-wrap items-start justify-between gap-3"
		data-tid="squad-card"
	>
		<div>
			<span class="label">{t({ locale: $localeStore, key: 'coach.squad' })}</span>
			<div class="code" data-tid="squad-code">{session.code}</div>
			<span class="text-fg-2 text-sm">{session.name}</span>
			<p class="text-fg-2 mt-1 text-xs">{t({ locale: $localeStore, key: 'coach.code.share' })}</p>
		</div>
		<div class="flex flex-col items-end gap-1.5 text-right">
			<span class="flex items-center gap-2">
				<span class="badge {realtimeLive ? 'badge-ok' : 'badge-warn'}">
					{t({
						locale: $localeStore,
						key: realtimeLive ? 'coach.realtime.on' : 'coach.realtime.off'
					})}
				</span>
				<InfoTip
					label={t({ locale: $localeStore, key: 'coach.live' })}
					text={t({ locale: $localeStore, key: 'coach.live.hint' })}
				/>
			</span>
			{#if nonNullish(updatedAt)}
				<p class="text-fg-2 m-0 text-xs">
					{t({
						locale: $localeStore,
						key: 'coach.publish.last',
						values: { when: formatWhen(updatedAt, LOCALE_TAG[$localeStore]) }
					})}
				</p>
			{/if}
		</div>
		<div class="flex w-full flex-wrap gap-2">
			<button
				class="btn btn-ghost px-3 py-2 text-sm"
				onclick={() =>
					copy({
						text: `${siteOrigin()}/athlete?code=${session.code}`,
						done: t({ locale: $localeStore, key: 'coach.link.athletes.copied' })
					})}
			>
				{t({ locale: $localeStore, key: 'coach.link.athletes' })}
			</button>
			<button
				class="btn btn-ghost px-3 py-2 text-sm"
				onclick={() =>
					copy({
						text: `${siteOrigin()}/coach?code=${session.code}&key=${session.coach_key}`,
						done: t({ locale: $localeStore, key: 'coach.link.copied' })
					})}
			>
				{t({ locale: $localeStore, key: 'coach.link.copy' })}
			</button>
			<button
				class="btn btn-ghost ml-auto px-3 py-2 text-sm"
				data-tid="coach-leave"
				onclick={clearCoachSession}
			>
				{t({ locale: $localeStore, key: 'coach.leave' })}
			</button>
		</div>
	</div>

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

	<div class="card flex flex-col gap-2" data-tid="squad-delete-card">
		<h3 class="text-fg-2 text-base font-bold tracking-[.08em]">
			{t({ locale: $localeStore, key: 'coach.squad.delete.title' })}
		</h3>
		<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.squad.delete.text' })}</p>
		<button
			class="btn btn-ghost self-start px-3 py-2 text-sm"
			data-tid="squad-delete"
			disabled={busy}
			onclick={() => void removeSquad()}
		>
			{t({ locale: $localeStore, key: 'coach.squad.delete' })}
		</button>
	</div>
{/if}
