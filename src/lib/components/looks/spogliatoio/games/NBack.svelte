<script lang="ts">
	import { NBackModel } from '#lib/components/games/NBack.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import Pad from '#lib/components/looks/spogliatoio/games/Pad.svelte';
	import Stage from '#lib/components/looks/spogliatoio/games/Stage.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(NBackModel, () => props);
</script>

<Stage feedback={feedback.last} timer={game}>
	{#snippet stimulus()}
		<!-- The letter goes away in the pause after an answer, so a repeat still reads as a new letter. -->
		<div class="text-accent min-h-[1em]" data-stim>{game.open ? game.trial.letter : ''}</div>
	{/snippet}
	{#snippet answers()}
		<Pad onclick={() => game.answer(true)}>
			<span class="text-3xl">{t({ locale: $localeStore, key: 'game.match' })}</span>
		</Pad>
		<Pad onclick={() => game.answer(false)}>
			<span class="text-3xl">{t({ locale: $localeStore, key: 'game.different' })}</span>
		</Pad>
	{/snippet}
</Stage>
