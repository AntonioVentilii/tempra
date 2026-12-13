<script lang="ts">
	import { mountGame } from '#lib/components/games/mountGame.js';
	import { NBackModel } from '#lib/components/games/NBack.model.svelte.js';
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	const game = mountGame(NBackModel, () => props);
</script>

<!-- The letter goes away in the pause after an answer, so a repeat still reads as a new letter. -->
<div class="stim min-h-[1em]" data-stim>{game.open ? game.trial.letter : ''}</div>
<div class="answers">
	<button class="btn btn-primary btn-pad" data-answer onclick={() => game.answer(true)}>
		{t({ locale: $localeStore, key: 'game.match' })}
	</button>
	<button class="btn btn-pad" data-answer onclick={() => game.answer(false)}>
		{t({ locale: $localeStore, key: 'game.different' })}
	</button>
</div>
<TrialTimer durationMs={game.timerMs} trialId={game.trialId} />
