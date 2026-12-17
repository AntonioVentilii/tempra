<script lang="ts">
	import { NBackModel } from '#lib/components/games/NBack.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import { GAME_PARTS } from '#lib/components/looks/game-parts.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(NBackModel, () => props);
</script>

<GAME_PARTS.stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<!-- The letter goes away in the pause after an answer, so a repeat still reads as a new letter. -->
		<div class="text-accent min-h-[1em]" data-stim>{game.open ? game.trial.letter : ''}</div>
	{/snippet}
	{#snippet answers()}
		<GAME_PARTS.answer onclick={() => game.answer(true)}>
			<span class="text-3xl">{t({ locale: $localeStore, key: 'game.match' })}</span>
		</GAME_PARTS.answer>
		<GAME_PARTS.answer onclick={() => game.answer(false)}>
			<span class="text-3xl">{t({ locale: $localeStore, key: 'game.different' })}</span>
		</GAME_PARTS.answer>
	{/snippet}
</GAME_PARTS.stage>
