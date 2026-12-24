<script lang="ts">
	import Bar from '#lib/components/looks/gioco/ui/Bar.svelte';
	import LevelBadge from '#lib/components/looks/gioco/ui/LevelBadge.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { XP_PER_LEVEL, type Level } from '#lib/utils/progress.utils.js';

	interface Props {
		/** May be read mid-count (a fractional `xp`) while the bar fills. */
		at: Level;
		/** The level was just reached: the badge pops. */
		reached?: boolean;
	}

	let { at, reached = false }: Props = $props();

	const xpText = $derived(
		t({
			locale: $localeStore,
			key: 'progress.xp',
			values: { xp: Math.round(at.xp), max: XP_PER_LEVEL }
		})
	);
</script>

<!-- The level badge, then the XP inside the level as a bar that fills. -->
<div class="flex items-center gap-3">
	<LevelBadge level={at.level} {reached} />
	<div class="flex flex-1 flex-col gap-1">
		<Bar
			share={at.xp / XP_PER_LEVEL}
			label={t({ locale: $localeStore, key: 'progress.xp.label' })}
			valuetext={xpText}
		/>
		<p class="tnum text-fg-2 text-xs font-semibold" aria-hidden="true">{xpText}</p>
	</div>
</div>
