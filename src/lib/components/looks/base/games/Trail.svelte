<script lang="ts">
	import { mountGame } from '#lib/components/games/mountGame.js';
	import { TrailModel } from '#lib/components/games/Trail.model.svelte.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	const game = mountGame(TrailModel, () => props);
</script>

{#if game.completed}
	<div class="stim text-ok">{t({ locale: $localeStore, key: 'session.grid.done' })}</div>
{:else}
	<div
		class="grid w-full max-w-[420px] gap-2"
		style="grid-template-columns: repeat({game.cols}, minmax(0, 1fr));"
	>
		{#each game.order as value (value)}
			<button
				class="btn tnum aspect-square p-0 text-2xl {value < game.next
					? 'bg-ok text-on-accent opacity-35'
					: ''}"
				data-answer
				disabled={value < game.next}
				onclick={() => game.tap(value)}
			>
				{value}
			</button>
		{/each}
	</div>
{/if}
