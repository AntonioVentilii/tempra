<script lang="ts">
	import { GoNoGoModel, type GoNoGoSignal } from '#lib/components/games/GoNoGo.model.svelte.js';
	import { mountGame } from '#lib/components/games/mountGame.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish } from '#lib/utils/nullish.utils.js';

	let props: GameProps = $props();

	const game = mountGame(GoNoGoModel, () => props);

	const background = (tone: GoNoGoSignal) =>
		isNullish(tone) ? 'transparent' : tone === 'go' ? 'var(--ok)' : 'var(--bad)';
</script>

<button
	class="font-display text-on-accent grid h-[140px] w-[140px] cursor-pointer place-items-center rounded-full border-0 text-3xl font-extrabold"
	data-stim
	data-answer
	style="background: {background(game.tone)};"
	aria-label={t({ locale: $localeStore, key: 'game.gonogo.name' })}
	onclick={game.tap}
>
	{isNullish(game.word) ? '' : t({ locale: $localeStore, key: `game.${game.word}` })}
</button>
