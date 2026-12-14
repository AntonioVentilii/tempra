<script lang="ts">
	import { TrailModel } from '#lib/components/games/Trail.model.svelte.js';
	import { mountWithFeedback } from '#lib/components/games/feedback.svelte.js';
	import Stage from '#lib/components/looks/gioco/games/Stage.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	const { game, feedback } = mountWithFeedback(TrailModel, () => props);
</script>

<!-- The grid is the stimulus: numbers as small pads, the ones done sink into the card. -->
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
					<button
						class="bg-bg-3 text-fg tnum aspect-square cursor-pointer rounded-xl border-0 text-[clamp(1.5rem,8vw,2.75rem)] shadow-[0_4px_0_color-mix(in_srgb,var(--bg-3)_55%,black)] transition-[translate,opacity] duration-75 active:translate-y-1 active:shadow-none disabled:cursor-default disabled:opacity-25 disabled:shadow-none"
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
