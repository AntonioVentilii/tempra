<script lang="ts">
	import { ArithmeticModel } from '#lib/components/games/Arithmetic.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/looks/essenziale/games/feedback.svelte.js';
	import Stage from '#lib/components/looks/essenziale/games/Stage.svelte';
	import Zone from '#lib/components/looks/essenziale/games/Zone.svelte';
	import type { GameProps } from '#lib/types/game.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(ArithmeticModel, () => props);
</script>

<Stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<div class="tnum" data-stim>{game.trial.prompt}</div>
	{/snippet}
	{#snippet answers()}
		{#each game.trial.choices as choice (choice)}
			<Zone onclick={() => game.answer(choice)}>
				<span class="tnum">{choice}</span>
			</Zone>
		{/each}
	{/snippet}
</Stage>
