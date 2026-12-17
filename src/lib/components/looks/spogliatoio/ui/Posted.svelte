<script lang="ts">
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import Sparkline from '#lib/components/ui/Sparkline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { BlockResult } from '#lib/types/result.js';
	import { formatPercent, formatRt } from '#lib/utils/format.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import type { Snippet } from 'svelte';

	interface Props {
		block: BlockResult;
		/** The small line over it: when, or the summary's title (`whoTag` h2). */
		who: string;
		whoTag?: 'p' | 'h2';
		/** The Tempra index drawn, while it counts up; the block's own by default. */
		index?: number;
		/** The indices up to this block, oldest first, for its trend. */
		trend?: number[];
		faded?: boolean;
		/** What the bubble says under the index; accuracy and reaction time by default. */
		children?: Snippet;
	}

	let {
		block,
		who,
		whoTag,
		index = block.index,
		trend = [],
		faded = false,
		children
	}: Props = $props();
</script>

<!-- A block the athlete played, posted in the room as their message: the index in volt, the
     trend beside it, what it says under it. -->
<Message {who} {whoTag} {faded}>
	<div class="flex items-end gap-3">
		<span class="heading text-accent tnum text-5xl leading-[.9]" data-kpi-value>{index}</span>
		{#if trend.length > 1}
			<Sparkline
				values={trend}
				width={104}
				height={34}
				label={t({ locale: $localeStore, key: 'summary.index' })}
			/>
		{/if}
	</div>
	{#if children}
		{@render children()}
	{:else}
		<p class="text-fg-2 tnum mt-1.5 text-sm">
			{formatPercent(block.accuracy)} · {formatRt(block.mean_rt_ms)}
		</p>
	{/if}
</Message>
