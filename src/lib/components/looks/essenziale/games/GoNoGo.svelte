<script lang="ts">
	import { GoNoGoModel } from '#lib/components/games/GoNoGo.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/looks/essenziale/games/feedback.svelte.js';
	import Stage from '#lib/components/looks/essenziale/games/Stage.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish } from '#lib/utils/nullish.utils.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(GoNoGoModel, () => props);
</script>

<!-- One big target: the disc is the stimulus and the answer; between stimuli it is chalk. -->
<Stage feedback={feedback.last}>
	{#snippet stimulus()}
		<button
			class={[
				'text-on-accent grid size-[min(80vw,40dvh)] cursor-pointer place-items-center rounded-full border-0 text-[clamp(4rem,20vw,7rem)] uppercase transition-colors duration-75',
				{
					'bg-bg-2': isNullish(game.tone),
					'bg-ok': game.tone === 'go',
					'bg-bad': game.tone === 'nogo'
				}
			]}
			data-stim
			data-answer
			aria-label={t({ locale: $localeStore, key: 'game.gonogo.name' })}
			onclick={game.tap}
		>
			{isNullish(game.word) ? '' : t({ locale: $localeStore, key: `game.${game.word}` })}
		</button>
	{/snippet}
</Stage>
