<script lang="ts">
	import { TrailModel } from '#lib/components/games/Trail.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import { GAME_PARTS } from '#lib/components/looks/game-parts.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	// The look's own stage and answer, so this one view draws the game in every look that uses it.
	const Stage = $derived(GAME_PARTS.stage);
	const Answer = $derived(GAME_PARTS.answer);

	const { game, feedback } = mountWithFeedback(TrailModel, () => props);
</script>

<!-- The grid is the stimulus: numbers as small answers, the ones done switched off. -->
<Stage feedback={feedback.last}>
	{#snippet stimulus()}
		{#if game.completed}
			<div class="text-ok text-5xl">{t({ locale: $localeStore, key: 'session.grid.done' })}</div>
		{:else}
			<div
				class="grid w-full max-w-lg gap-2"
				style:grid-template-columns="repeat({game.cols}, minmax(0, 1fr))"
			>
				{#each game.order as value (value)}
					<Answer
						class="aspect-square"
						disabled={value < game.next}
						onclick={() => game.tap(value)}
					>
						<span class="tnum text-[clamp(1.5rem,8vw,2.75rem)]">{value}</span>
					</Answer>
				{/each}
			</div>
		{/if}
	{/snippet}
</Stage>
