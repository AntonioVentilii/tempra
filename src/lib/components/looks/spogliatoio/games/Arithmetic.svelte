<script lang="ts">
	import { ArithmeticModel } from '#lib/components/games/Arithmetic.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import Pad from '#lib/components/looks/spogliatoio/games/Pad.svelte';
	import Stage from '#lib/components/looks/spogliatoio/games/Stage.svelte';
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
			<Pad onclick={() => game.answer(choice)}>
				<span class="tnum">{choice}</span>
			</Pad>
		{/each}
	{/snippet}
</Stage>
