<script lang="ts">
	import { GoNoGoModel } from '#lib/components/games/GoNoGo.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import { GAME_PARTS } from '#lib/components/looks/game-parts.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish } from '#lib/utils/nullish.utils.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(GoNoGoModel, () => props);
</script>

<!-- One big target, for the looks that draw Go/No-Go as a disc: the disc is the stimulus and the
     answer, in the look's ok and bad colours; between stimuli it sinks into the card. -->
<GAME_PARTS.stage feedback={feedback.last}>
	{#snippet stimulus()}
		<button
			class={[
				'text-on-accent grid size-[min(72vw,36dvh)] cursor-pointer place-items-center rounded-full border-0 text-[clamp(3.5rem,18vw,6rem)] transition-[background-color,translate] duration-75 active:translate-y-1',
				{
					'bg-bg-3': isNullish(game.tone),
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
</GAME_PARTS.stage>
