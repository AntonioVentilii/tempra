<script lang="ts">
	import { StroopModel } from '#lib/components/games/Stroop.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/looks/essenziale/games/feedback.svelte.js';
	import Stage from '#lib/components/looks/essenziale/games/Stage.svelte';
	import Zone from '#lib/components/looks/essenziale/games/Zone.svelte';
	import { STROOP_LABEL_HEX } from '#lib/constants/stroop.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(StroopModel, () => props);
</script>

<!-- On chalk the inks are the deeper shade the game keeps for a light ground. -->
<Stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<div data-stim style:color={game.trial.ink.lightHex}>
			{t({ locale: $localeStore, key: game.trial.word.key })}
		</div>
	{/snippet}
	{#snippet answers()}
		{#each game.trial.buttons as button (button.ink.key)}
			<Zone
				ink={button.ink.lightHex}
				label={t({ locale: $localeStore, key: button.ink.key })}
				onclick={() => game.answer(button.ink)}
			>
				<span
					class="font-body absolute bottom-3 left-4 text-xl font-bold"
					style:color={STROOP_LABEL_HEX}
				>
					{t({ locale: $localeStore, key: button.label.key })}
				</span>
			</Zone>
		{/each}
	{/snippet}
</Stage>
