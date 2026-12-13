<script lang="ts">
	import { mountGame } from '#lib/components/games/mountGame.js';
	import { StroopModel } from '#lib/components/games/Stroop.model.svelte.js';
	import TrialTimer from '#lib/components/ui/TrialTimer.svelte';
	import { STROOP_LABEL_HEX } from '#lib/constants/stroop.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let props: GameProps = $props();

	const game = mountGame(StroopModel, () => props);
</script>

<div class="stim" data-stim style="color: {game.trial.ink.hex};">
	{t({ locale: $localeStore, key: game.trial.word.key })}
</div>
<div class="answers answers-4">
	{#each game.trial.buttons as button (button.ink.key)}
		<button
			class="btn btn-pad"
			data-answer
			style="background: {button.ink.hex}; color: {STROOP_LABEL_HEX};"
			aria-label={t({ locale: $localeStore, key: button.ink.key })}
			onclick={() => game.answer(button.ink)}
		>
			{t({ locale: $localeStore, key: button.label.short })}
		</button>
	{/each}
</div>
<TrialTimer durationMs={game.timerMs} trialId={game.trialId} />
