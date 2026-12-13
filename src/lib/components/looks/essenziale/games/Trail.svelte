<script lang="ts">
	import { TrailModel } from '#lib/components/games/Trail.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/looks/essenziale/games/feedback.svelte.js';
	import Stage from '#lib/components/looks/essenziale/games/Stage.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(TrailModel, () => props);
</script>

<!-- The grid is the stimulus: numbers as zones edge to edge, the ones done fade to chalk. -->
<Stage feedback={feedback.last}>
	{#snippet stimulus()}
		{#if game.completed}
			<div class="text-ok">{t({ locale: $localeStore, key: 'session.grid.done' })}</div>
		{:else}
			<div
				class="grid w-full max-w-lg gap-[3px]"
				style:grid-template-columns="repeat({game.cols}, minmax(0, 1fr))"
			>
				{#each game.order as value (value)}
					<button
						class="bg-bg-2 text-fg active:bg-bg-3 tnum aspect-square cursor-pointer border-0 text-[clamp(1.75rem,9vw,3rem)] transition-opacity disabled:cursor-default disabled:bg-transparent disabled:opacity-25"
						data-answer
						disabled={value < game.next}
						onclick={() => game.tap(value)}
					>
						{value}
					</button>
				{/each}
			</div>
		{/if}
	{/snippet}
</Stage>
