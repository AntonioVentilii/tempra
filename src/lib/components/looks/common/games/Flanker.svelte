<script lang="ts">
	import { FLANKER_ARROWS, FlankerModel } from '#lib/components/games/Flanker.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import { GAME_PARTS } from '#lib/components/looks/game-parts.js';
	import type { GameProps } from '#lib/types/game.js';

	let props: GameProps = $props();

	// The look's own stage and answer, so this one view draws the game in every look that uses it.
	const Stage = $derived(GAME_PARTS.stage);
	const Answer = $derived(GAME_PARTS.answer);

	const { game, feedback } = mountWithFeedback(FlankerModel, () => props);
</script>

<Stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<!-- Up to seven arrows, upright: smaller than a word, still the biggest thing on the stage. -->
		<div
			class="font-body text-[clamp(2.25rem,10vw,4.5rem)] tracking-[.08em] not-italic"
			data-stim
			aria-label={FLANKER_ARROWS[game.trial.target]}
		>
			{game.trial.row.map((dir) => FLANKER_ARROWS[dir]).join('')}
		</div>
	{/snippet}
	{#snippet answers()}
		<Answer label={FLANKER_ARROWS.L} onclick={() => game.answer('L')}>{FLANKER_ARROWS.L}</Answer>
		<Answer label={FLANKER_ARROWS.R} onclick={() => game.answer('R')}>{FLANKER_ARROWS.R}</Answer>
	{/snippet}
</Stage>
