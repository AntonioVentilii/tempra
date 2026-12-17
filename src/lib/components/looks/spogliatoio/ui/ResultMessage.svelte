<script lang="ts">
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { RemoteResult } from '#lib/types/result.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { resultTextsOf } from '#lib/utils/result.utils.js';

	interface Props {
		row: RemoteResult;
	}

	let { row }: Props = $props();

	const texts = $derived(resultTextsOf({ row, locale: $localeStore }));
</script>

<!-- A block an athlete sent, as their message in the coach's room: the index in volt, the level,
     accuracy, reaction time and points, and when it arrived. -->
<Message athlete={row.athlete} data-tid="result">
	<p class="flex items-baseline gap-2">
		<span class="heading text-accent tnum text-3xl leading-none">{texts.index}</span>
		<span class="text-fg-2 text-sm">
			{t({ locale: $localeStore, key: 'coach.results.diff' })}
			<b class="text-fg tnum">{texts.difficulty}</b>
		</span>
	</p>
	<p class="text-fg-2 tnum mt-1 text-sm">
		{texts.accuracy} · {texts.rt} ·
		{t({ locale: $localeStore, key: 'session.points', values: { n: texts.score } })}
	</p>
	<time class="text-fg-2 mt-1 block text-right text-[.7rem]" datetime={row.created_at}>
		{texts.when}
	</time>
</Message>
