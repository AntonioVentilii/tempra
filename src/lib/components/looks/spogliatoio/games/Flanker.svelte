<script lang="ts">
	import { FLANKER_ARROWS, FlankerModel } from '#lib/components/games/Flanker.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import Pad from '#lib/components/looks/spogliatoio/games/Pad.svelte';
	import Stage from '#lib/components/looks/spogliatoio/games/Stage.svelte';
	import type { GameProps } from '#lib/types/game.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(FlankerModel, () => props);
</script>

<Stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<!-- Up to seven arrows, upright: smaller than a word, still the biggest thing on the card. -->
		<div
			class="font-body text-[clamp(2.25rem,10vw,4.5rem)] tracking-[.08em] not-italic"
			data-stim
			aria-label={FLANKER_ARROWS[game.trial.target]}
		>
			{game.trial.row.map((dir) => FLANKER_ARROWS[dir]).join('')}
		</div>
	{/snippet}
	{#snippet answers()}
		<Pad label={FLANKER_ARROWS.L} onclick={() => game.answer('L')}>{FLANKER_ARROWS.L}</Pad>
		<Pad label={FLANKER_ARROWS.R} onclick={() => game.answer('R')}>{FLANKER_ARROWS.R}</Pad>
	{/snippet}
</Stage>
