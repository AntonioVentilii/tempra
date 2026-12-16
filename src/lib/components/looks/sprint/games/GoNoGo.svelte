<script lang="ts">
	import { GoNoGoModel } from '#lib/components/games/GoNoGo.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import Stage from '#lib/components/looks/sprint/games/Stage.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish } from '#lib/utils/nullish.utils.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(GoNoGoModel, () => props);
</script>

<!-- One big target: the block is the stimulus and the answer; between stimuli it goes back to asphalt. -->
<Stage feedback={feedback.last}>
	{#snippet stimulus()}
		<button
			class={[
				'text-on-accent grid h-[min(56vw,30dvh)] w-[min(78vw,40dvh)] -skew-x-6 cursor-pointer place-items-center border-0 text-[clamp(3.5rem,18vw,6rem)] transition-[translate] duration-75 active:translate-x-1',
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
			<span class="skew-x-6">
				{isNullish(game.word) ? '' : t({ locale: $localeStore, key: `game.${game.word}` })}
			</span>
		</button>
	{/snippet}
</Stage>
