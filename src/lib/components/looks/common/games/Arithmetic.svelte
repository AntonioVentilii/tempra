<script lang="ts">
	import { ArithmeticModel } from '#lib/components/games/Arithmetic.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import { GAME_PARTS } from '#lib/components/looks/game-parts.js';
	import type { GameProps } from '#lib/types/game.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(ArithmeticModel, () => props);
</script>

<GAME_PARTS.stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<div class="tnum" data-stim>{game.trial.prompt}</div>
	{/snippet}
	{#snippet answers()}
		{#each game.trial.choices as choice (choice)}
			<GAME_PARTS.answer onclick={() => game.answer(choice)}>
				<span class="tnum">{choice}</span>
			</GAME_PARTS.answer>
		{/each}
	{/snippet}
</GAME_PARTS.stage>
