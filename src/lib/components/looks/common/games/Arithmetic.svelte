<script lang="ts">
	import { ArithmeticModel } from '#lib/components/games/Arithmetic.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import { GAME_PARTS } from '#lib/components/looks/game-parts.js';
	import type { GameProps } from '#lib/types/game.js';

	let props: GameProps = $props();

	// The look's own stage and answer, so this one view draws the game in every look that uses it.
	const Stage = $derived(GAME_PARTS.stage);
	const Answer = $derived(GAME_PARTS.answer);

	const { game, feedback } = mountWithFeedback(ArithmeticModel, () => props);
</script>

<Stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<div class="tnum" data-stim>{game.trial.prompt}</div>
	{/snippet}
	{#snippet answers()}
		{#each game.trial.choices as choice (choice)}
			<Answer onclick={() => game.answer(choice)}>
				<span class="tnum">{choice}</span>
			</Answer>
		{/each}
	{/snippet}
</Stage>
