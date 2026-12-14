<script lang="ts">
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

	const xp = $derived(Math.round(at.xp));
	const xpText = $derived(
		t({ locale: $localeStore, key: 'progress.xp', values: { xp, max: XP_PER_LEVEL } })
	);
</script>

<!-- The level badge, then the XP inside the level as a bar that fills. -->
<div class="flex items-center gap-3">
	<LevelBadge level={at.level} {reached} />
	<div class="flex flex-1 flex-col gap-1">
		<div
			class="bg-bg-3 h-3 overflow-hidden rounded-full"
			role="progressbar"
			aria-label="XP"
			aria-valuemin={0}
			aria-valuemax={XP_PER_LEVEL}
			aria-valuenow={xp}
			aria-valuetext={xpText}
		>
			<i class="bg-accent block h-full rounded-full" style:width="{(at.xp / XP_PER_LEVEL) * 100}%"
			></i>
		</div>
		<p class="tnum text-fg-2 text-xs font-semibold" aria-hidden="true">{xpText}</p>
	</div>
</div>
