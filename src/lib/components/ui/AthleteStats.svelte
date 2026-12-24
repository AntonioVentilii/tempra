<script lang="ts">
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteSummary } from '#lib/types/roster.js';
	import { formatPercent } from '#lib/utils/format.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { formatWhen } from '#lib/utils/time.utils.js';

	interface Props {
		athlete: AthleteSummary;
	}

	let { athlete }: Props = $props();
</script>

<!-- An athlete opened on the roster: accuracy and the last block, laid out by the look next to its sparkline
     (ui/ pieces import no component, so the look draws the sparkline). -->
<span class="text-fg-2 tnum text-sm">
	{t({ locale: $localeStore, key: 'summary.accuracy' })}
	{formatPercent(athlete.meanAccuracy)}
</span>
{#if nonNullish(athlete.lastAt)}
	<span class="text-fg-2 tnum text-sm">
		{formatWhen({ iso: athlete.lastAt, locale: LOCALE_TAG[$localeStore] })}
	</span>
{/if}
