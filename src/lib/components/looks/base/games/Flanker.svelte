<script lang="ts">
	import { FLANKER_ARROWS, FlankerModel } from '#lib/components/games/Flanker.model.svelte.js';
	import { mountGame } from '#lib/components/games/mountGame.js';
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import type { GameProps } from '#lib/types/game.js';

	let props: GameProps = $props();

	const game = mountGame(FlankerModel, () => props);
</script>

<div
	class="stim stim-small tracking-[.1em]"
	data-stim
	aria-label={FLANKER_ARROWS[game.trial.target]}
>
	{game.trial.row.map((dir) => FLANKER_ARROWS[dir]).join(' ')}
</div>
<div class="answers">
	<button
		class="btn btn-pad"
		data-answer
		aria-label={FLANKER_ARROWS.L}
		onclick={() => game.answer('L')}
	>
		{FLANKER_ARROWS.L}
	</button>
	<button
		class="btn btn-pad"
		data-answer
		aria-label={FLANKER_ARROWS.R}
		onclick={() => game.answer('R')}
	>
		{FLANKER_ARROWS.R}
	</button>
</div>
<TrialTimer durationMs={game.timerMs} trialId={game.trialId} />
