<script lang="ts">
	import { GoNoGoModel, type GoNoGoPhase } from '#lib/components/games/GoNoGo.model.svelte.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { GameProps } from '#lib/types/game.js';
	import type { I18nKey } from '#lib/utils/i18n.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish } from '#lib/utils/nullish.utils.js';
	import { onMount, untrack } from 'svelte';

	let props: GameProps = $props();

	const game = new GoNoGoModel(untrack(() => props));

	const BACKGROUND: Record<GoNoGoPhase, string> = {
		idle: 'transparent',
		go: 'var(--ok)',
		nogo: 'var(--bad)',
		'nogo-deceptive': 'var(--ok)'
	};
	const LABEL: Record<GoNoGoPhase, I18nKey | undefined> = {
		idle: undefined,
		go: 'game.go',
		nogo: 'game.nogo',
		'nogo-deceptive': 'game.nogo'
	};

	const label = $derived(LABEL[game.phase]);

	onMount(game.start);
</script>

<button
	class="font-display text-on-accent grid h-[140px] w-[140px] cursor-pointer place-items-center rounded-full border-0 text-3xl font-extrabold"
	data-stim
	data-answer
	style="background: {BACKGROUND[game.phase]};"
	aria-label={t({ locale: $localeStore, key: 'game.gonogo.name' })}
	onclick={game.tap}
>
	{isNullish(label) ? '' : t({ locale: $localeStore, key: label })}
</button>
<p class="hint">{t({ locale: $localeStore, key: 'game.gonogo.hint' })}</p>
