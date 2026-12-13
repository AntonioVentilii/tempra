<script lang="ts">
	import { FlankerModel, type FlankerDir } from '#lib/components/games/Flanker.model.svelte.js';
	import TrialTimer from '#lib/components/looks/base/TrialTimer.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { onMount, untrack } from 'svelte';

	let props: GameProps = $props();

	const game = new FlankerModel(untrack(() => props));

	const arrow = (dir: FlankerDir) => (dir === 'L' ? '←' : '→');

	onMount(game.start);
</script>

<div class="stim stim-small tracking-[.1em]" data-stim aria-label={arrow(game.trial.target)}>
	{game.trial.row.map(arrow).join(' ')}
</div>
<div class="answers">
	<button class="btn btn-pad" data-answer aria-label="←" onclick={() => game.answer('L')}>←</button>
	<button class="btn btn-pad" data-answer aria-label="→" onclick={() => game.answer('R')}>→</button>
</div>
<TrialTimer durationMs={game.timerMs} trialId={game.trialId} />
<p class="hint">{t({ locale: $localeStore, key: 'game.flanker.hint' })}</p>
