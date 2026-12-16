<script lang="ts">
	import { StroopModel } from '#lib/components/games/Stroop.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import { GAME_PARTS } from '#lib/components/looks/game-parts.js';
	import { STROOP_LABEL_HEX } from '#lib/constants/stroop.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	// The look's own stage and answer, so this one view draws the game in every look that uses it.
	const Stage = $derived(GAME_PARTS.stage);
	const Answer = $derived(GAME_PARTS.answer);

	const { game, feedback } = mountWithFeedback(StroopModel, () => props);
</script>

<!-- The inks in the bright shade the game keeps for a dark ground: the looks that use this view are dark. -->
<Stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<div data-stim style:color={game.trial.ink.hex}>
			{t({ locale: $localeStore, key: game.trial.word.key })}
		</div>
	{/snippet}
	{#snippet answers()}
		{#each game.trial.buttons as button (button.ink.key)}
			<Answer
				ink={button.ink.hex}
				label={t({ locale: $localeStore, key: button.ink.key })}
				onclick={() => game.answer(button.ink)}
			>
				<span class="text-2xl" style:color={STROOP_LABEL_HEX}>
					{t({ locale: $localeStore, key: button.label.key })}
				</span>
			</Answer>
		{/each}
	{/snippet}
</Stage>
