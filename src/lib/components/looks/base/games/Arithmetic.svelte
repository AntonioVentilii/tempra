<script lang="ts">
	import { ArithmeticModel } from '#lib/components/games/Arithmetic.model.svelte.js';
	import TrialTimer from '#lib/components/looks/base/TrialTimer.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { onMount, untrack } from 'svelte';

	let props: GameProps = $props();

	const game = new ArithmeticModel(untrack(() => props));

	onMount(game.start);
</script>

<div class="stim tnum" data-stim>{game.trial.prompt}</div>
<div class="answers">
	{#each game.trial.choices as choice (choice)}
		<button class="btn tnum" data-answer onclick={() => game.answer(choice)}>{choice}</button>
	{/each}
</div>
<TrialTimer durationMs={game.timerMs} trialId={game.trialId} />
<p class="hint">{t({ locale: $localeStore, key: 'game.math.hint' })}</p>
