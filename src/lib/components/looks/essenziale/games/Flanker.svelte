<script lang="ts">
	import { FLANKER_ARROWS, FlankerModel } from '#lib/components/games/Flanker.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/looks/essenziale/games/feedback.svelte.js';
	import Stage from '#lib/components/looks/essenziale/games/Stage.svelte';
	import Zone from '#lib/components/looks/essenziale/games/Zone.svelte';
	import type { GameProps } from '#lib/types/game.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(FlankerModel, () => props);
</script>

<Stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<!-- Up to seven arrows: smaller than a word, still the biggest thing on screen. -->
		<div
			class="text-[clamp(2.5rem,11vw,5rem)] tracking-[.08em]"
			data-stim
			aria-label={FLANKER_ARROWS[game.trial.target]}
		>
			{game.trial.row.map((dir) => FLANKER_ARROWS[dir]).join('')}
		</div>
	{/snippet}
	{#snippet answers()}
		<Zone label={FLANKER_ARROWS.L} onclick={() => game.answer('L')}>{FLANKER_ARROWS.L}</Zone>
		<Zone label={FLANKER_ARROWS.R} onclick={() => game.answer('R')}>{FLANKER_ARROWS.R}</Zone>
	{/snippet}
</Stage>
