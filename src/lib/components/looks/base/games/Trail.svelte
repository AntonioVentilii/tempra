<script lang="ts">
	import { TrailModel } from '#lib/components/games/Trail.model.svelte.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { onMount, untrack } from 'svelte';

	let props: GameProps = $props();

	const game = new TrailModel(untrack(() => props));

	onMount(game.start);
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
<p class="hint">{t({ locale: $localeStore, key: 'game.trail.hint' })}</p>
