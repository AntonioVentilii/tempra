<script lang="ts">
	import { page } from '$app/state';
	import { ATHLETE_VIEWS } from '#lib/components/looks/athlete.js';
	import BlockRunner from '#lib/components/session/BlockRunner.svelte';
	import { CONFIG_POLL_MS, SQUAD_CODE_LENGTH } from '#lib/constants/config.constants.js';
	import { track } from '#lib/services/analytics.service.js';
	import { joinSquadChannel, type SquadChannel } from '#lib/services/realtime.service.js';
	import { getSquad, submitResult } from '#lib/services/squad.service.js';
	import { signInStore } from '#lib/stores/account.store.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { offerLooks } from '#lib/stores/look.store.js';
	import { flushOutbox, outboxStore, queueResult } from '#lib/stores/outbox.store.js';
	import {
		accountProgressStore,
		addResult,
		blockSaved,
		readAdaptedDifficulty,
		progressStore,
		resultsStore,
		writeAdaptedDifficulty
	} from '#lib/stores/results.store.js';
	import {
		athleteNameStore,
		enterSquad,
		leaveSquad,
		setAthleteName,
		setSquad,
		squadStore
	} from '#lib/stores/squad.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type { Difficulty, GameKey } from '#lib/types/config.js';
	import type { PresenceStatus } from '#lib/types/presence.js';
	import type { AthleteProgress, BlockResult, GameStats } from '#lib/types/result.js';
	import { deviceProgressOf, NO_PROGRESS, progressKeyOf } from '#lib/utils/progress.utils.js';
	import { signedInUserId } from '#lib/utils/account.utils.js';
	import { blockSetupOf } from '#lib/utils/analytics.utils.js';
	import { deviceId } from '#lib/utils/device.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import { accuracyOf, adaptDifficulty, meanRtOf, tempraIndex } from '#lib/utils/scoring.utils.js';
	import { toSeconds } from '#lib/utils/time.utils.js';
	import { onMount, untrack } from 'svelte';

	type View = 'home' | 'session' | 'summary';

	let view = $state<View>('home');
	let joining = $state(false);
	let joinError = $state<string | undefined>(undefined);
	let realtimeLive = $state(false);
	let lastResult = $state<BlockResult | undefined>(undefined);
	let nextDifficulty = $state<Difficulty | undefined>(undefined);
	let sessionDifficulty = $state<Difficulty>(3);
	let channel: SquadChannel | undefined;

	const {
		athleteJoin: AthleteJoin,
		athleteHome: AthleteHome,
		summary: Summary
	} = $derived(ATHLETE_VIEWS);

	const squad = $derived($squadStore);
	const code = $derived(squad?.code);
	const myHistory = $derived($resultsStore.filter((r) => r.athlete === $athleteNameStore));
	const earlierBlocks = $derived(myHistory.filter((r) => r.at !== lastResult?.at));
	// Signed in, the person's own wherever they played; otherwise, or until it is read, the device's.
	const myProgress = $derived(
		$accountProgressStore ??
			deviceProgressOf({
				stored:
					$progressStore[progressKeyOf({ code: squad?.code ?? '', athlete: $athleteNameStore })],
				blocks: myHistory
			})
	);
	// The progress the summary adds the last block to, taken just before it counts.
	let progressBefore = $state<AthleteProgress>(NO_PROGRESS);

	// The last thing said to the squad, said again when the channel comes back after a drop.
	let presence: { status: PresenceStatus; game?: GameKey } = { status: 'idle' };

	const announce = (status: PresenceStatus, game?: GameKey) => {
		presence = { status, game };

		if (isNullish(channel) || $athleteNameStore.length === 0) {
			return;
		}

		void channel.track({
			role: 'athlete',
			name: $athleteNameStore,
			status,
			game,
			since: new Date().toISOString()
		});
	};

	const join = async ({ code: typedCode, name: typedName }: { code: string; name: string }) => {
		const code = typedCode.trim().toUpperCase();
		const name = typedName.trim();

		if (code.length !== SQUAD_CODE_LENGTH || name.length === 0) {
			return;
		}

		joining = true;
		joinError = undefined;

		try {
			if (!(await enterSquad({ code, name }))) {
				joinError = t({ locale: $localeStore, key: 'join.error.notfound' });
			}
		} catch {
			joinError = t({ locale: $localeStore, key: 'join.error.offline' });
		} finally {
			joining = false;
		}
	};

	// Reads the squad again and answers whether anything changed.
	const refreshConfig = async (): Promise<boolean> => {
		if (isNullish(squad)) {
			return false;
		}

		try {
			const asked = squad.code;
			const fresh = await getSquad({ code: asked });

			// Left meanwhile, or in another squad: a late answer must not bring this one back. The store
			// itself, since `squad` stands still once the page is left.
			if ($squadStore?.code !== asked) {
				return false;
			}

			// Compared whole: signing in or losing one's own program changes it, and not its date.
			if (nonNullish(fresh) && JSON.stringify(fresh) !== JSON.stringify(squad)) {
				setSquad(fresh);

				return true;
			}
		} catch {
			// Offline: keep the cached config, the poll retries.
		}

		return false;
	};

	const refreshAndSay = async () => {
		if (await refreshConfig()) {
			toast(t({ locale: $localeStore, key: 'athlete.config.live' }));
		}
	};

	// One channel per joined squad: config pushes in, presence out. A slow poll backs it up. It
	// follows the code alone: a new config must not drop the athlete from the coach's live roster.
	$effect(() => {
		if (isNullish(code)) {
			return;
		}

		void untrack(refreshConfig);
		channel = joinSquadChannel({
			code,
			presenceKey: `athlete:${deviceId()}`,
			onConfigChanged: () => void refreshAndSay(),
			onStatus: (live) => {
				realtimeLive = live;

				if (live) {
					announce(presence.status, presence.game);
				}
			}
		});
		const poll = setInterval(() => void refreshAndSay(), CONFIG_POLL_MS);

		return () => {
			channel?.leave();
			channel = undefined;
			clearInterval(poll);
			realtimeLive = false;
		};
	});

	onMount(() => {
		void flushOutbox();
		const onOnline = () => void flushOutbox();
		window.addEventListener('online', onOnline);

		return () => window.removeEventListener('online', onOnline);
	});

	const rename = (typed: string) => {
		setAthleteName(typed.trim());
		announce('idle');
	};

	const start = (typed: string) => {
		if (isNullish(squad)) {
			return;
		}

		const name = typed.trim();

		if (name.length === 0) {
			return;
		}

		setAthleteName(name);
		sessionDifficulty = squad.config.auto_adapt
			? (readAdaptedDifficulty({ athlete: name }) ?? squad.config.difficulty)
			: squad.config.difficulty;
		view = 'session';
		announce('block');
		track('block_started', blockSetupOf(squad.config));
	};

	const finish = async (games: GameStats[], durationMs: number) => {
		if (isNullish(squad)) {
			return;
		}

		const accuracy = accuracyOf(games);
		const meanRt = meanRtOf(games);
		const result: BlockResult = {
			at: new Date().toISOString(),
			athlete: $athleteNameStore,
			difficulty: sessionDifficulty,
			score: games.reduce((s, g) => s + g.score, 0),
			accuracy,
			mean_rt_ms: meanRt,
			index: tempraIndex({ accuracy, meanRt, difficulty: sessionDifficulty }),
			duration_ms: durationMs,
			games
		};
		lastResult = result;
		progressBefore = myProgress;
		addResult({ result, code: squad.code });

		if (squad.config.auto_adapt) {
			nextDifficulty = adaptDifficulty({ current: sessionDifficulty, accuracy });
			writeAdaptedDifficulty({ athlete: result.athlete, difficulty: nextDifficulty });
		} else {
			nextDifficulty = undefined;
		}

		view = 'summary';
		announce('idle');
		offerLooks();
		track('block_finished', { seconds: toSeconds(durationMs) });

		const outgoing = { code: squad.code, result, account: signedInUserId($signInStore) };

		try {
			await submitResult(outgoing);
			blockSaved();
			void channel?.announceResult();
			toast(t({ locale: $localeStore, key: 'summary.saved' }));
		} catch {
			queueResult(outgoing);
			toast(t({ locale: $localeStore, key: 'summary.queued' }));
		}
	};

	const abort = (durationMs: number, game?: GameKey) => {
		track('block_aborted', { seconds: toSeconds(durationMs), game });
		view = 'home';
		announce('idle');
		toast(t({ locale: $localeStore, key: 'session.aborted' }));
	};
</script>

{#if isNullish(squad)}
	<AthleteJoin
		code={page.url.searchParams.get('code')?.toUpperCase() ?? ''}
		name={$athleteNameStore}
		{joining}
		error={joinError}
		onJoin={(typed) => void join(typed)}
	/>
{:else if view === 'session'}
	<BlockRunner
		config={squad.config}
		difficulty={sessionDifficulty}
		onDone={(games, durationMs) => void finish(games, durationMs)}
		onAbort={abort}
		onGameChange={(game) => announce('block', game)}
	/>
{:else if view === 'summary' && nonNullish(lastResult)}
	<Summary
		result={lastResult}
		{nextDifficulty}
		history={earlierBlocks}
		progress={progressBefore}
		onBack={() => (view = 'home')}
	/>
{:else}
	<AthleteHome
		{squad}
		name={$athleteNameStore}
		{realtimeLive}
		pending={$outboxStore.length}
		history={myHistory}
		progress={myProgress}
		onRename={rename}
		onStart={start}
		onLeave={leaveSquad}
	/>
{/if}
