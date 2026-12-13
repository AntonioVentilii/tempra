<script lang="ts">
	import { ArithmeticModel } from '#lib/components/games/Arithmetic.model.svelte.js';
	import { mountGame } from '#lib/components/games/mountGame.js';
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import type { GameProps } from '#lib/types/game.js';

	let props: GameProps = $props();

	const game = mountGame(ArithmeticModel, () => props);
</script>

<div class="stim tnum" data-stim>{game.trial.prompt}</div>
<div class="answers">
	{#each game.trial.choices as choice (choice)}
		<button class="btn tnum" data-answer onclick={() => game.answer(choice)}>{choice}</button>
	{/each}
</div>
<TrialTimer durationMs={game.timerMs} trialId={game.trialId} />
