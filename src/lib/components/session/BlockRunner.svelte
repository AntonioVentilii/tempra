<script lang="ts">
	import { VIEWS } from '#lib/components/looks/index.js';
	import {
		BLOCK_TAIL_S,
		INTERSTITIAL_MS,
		MIN_GAME_SLOT_S
	} from '#lib/constants/config.constants.js';
	import { hapticBlockEnd, hapticTap, hapticTrial } from '#lib/services/haptics.service.js';
	import type { Difficulty, GameKey, SquadConfig } from '#lib/types/config.js';
	import type { GameStats, TrialOutcome } from '#lib/types/result.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { sleep } from '#lib/utils/random.utils.js';
	import { gameScore } from '#lib/utils/scoring.utils.js';
	import { onMount } from 'svelte';

	interface Props {
		config: SquadConfig;
		difficulty: Difficulty;
		onDone: (games: GameStats[], durationMs: number) => void;
		onAbort: () => void;
		onGameChange?: (game: GameKey | undefined) => void;
	}

	let { config, difficulty, onDone, onAbort, onGameChange }: Props = $props();

	const total = $derived(config.block_duration_s);
	const games = $derived<GameKey[]>(config.games.length > 0 ? config.games : ['stroop']);

	let elapsedS = $state(0);
	let gameLeftS = $state(0);
	let currentGame = $state<GameKey | undefined>(undefined);
	let showingGame = $state(false);
	let finished: GameStats[] = [];
	let bankedScore = $state(0);
	let live = $state({ correct: 0, wrong: 0, rts: [] as number[] });
	let aborted = false;

	const liveScore = $derived(
		bankedScore +
			gameScore({ correct: live.correct, wrong: live.wrong, penalty: config.penalty_on_error })
	);
	const leftS = $derived(Math.max(0, total - elapsedS));
	const Game = $derived(nonNullish(currentGame) ? VIEWS.games[currentGame] : undefined);
	const Block = VIEWS.screens.block;

	const onTrial = ({ correct, rt_ms }: TrialOutcome) => {
		hapticTrial({ correct, rt_ms });
		live = {
			correct: live.correct + (correct ? 1 : 0),
			wrong: live.wrong + (correct ? 0 : 1),
			rts: nonNullish(rt_ms) ? [...live.rts, rt_ms] : live.rts
		};
	};

	const abort = () => {
		hapticTap();
		aborted = true;
	};

	onMount(() => {
		const startedAt = Date.now();
		const tick = setInterval(() => {
			elapsedS = (Date.now() - startedAt) / 1000;
		}, 250);

		const run = async () => {
			let index = 0;

			while (!aborted && (Date.now() - startedAt) / 1000 < total - BLOCK_TAIL_S) {
				const key = games[index % games.length];
				index++;
				const remaining = total - (Date.now() - startedAt) / 1000;
				const slotS = Math.max(
					MIN_GAME_SLOT_S,
					Math.min(config.game_duration_s, Math.floor(remaining))
				);

				currentGame = key;
				onGameChange?.(key);
				showingGame = false;
				await sleep(INTERSTITIAL_MS);

				if (aborted) {
					break;
				}

				live = { correct: 0, wrong: 0, rts: [] };
				showingGame = true;
				const gameStart = Date.now();
				gameLeftS = slotS;

				while (!aborted && Date.now() - gameStart < slotS * 1000) {
					gameLeftS = Math.ceil(slotS - (Date.now() - gameStart) / 1000);
					await sleep(200);
				}

				showingGame = false;
				const score = gameScore({
					correct: live.correct,
					wrong: live.wrong,
					penalty: config.penalty_on_error
				});
				finished = [
					...finished,
					{ game: key, correct: live.correct, wrong: live.wrong, rts_ms: live.rts, score }
				];
				bankedScore += score;
				live = { correct: 0, wrong: 0, rts: [] };
			}

			clearInterval(tick);
			onGameChange?.(undefined);

			if (aborted) {
				onAbort();

				return;
			}

			hapticBlockEnd();
			onDone(finished, Date.now() - startedAt);
		};

		void run();

		return () => {
			aborted = true;
			clearInterval(tick);
		};
	});
</script>

<Block
	game={currentGame}
	playing={showingGame}
	{difficulty}
	{leftS}
	{gameLeftS}
	progress={Math.min(1, elapsedS / total)}
	points={liveScore}
	distractors={config.distractors}
	onAbort={abort}
>
	{#if nonNullish(Game)}
		{#key currentGame + ':' + bankedScore}
			<Game {difficulty} timePressure={config.time_pressure} {onTrial} />
		{/key}
	{/if}
</Block>
