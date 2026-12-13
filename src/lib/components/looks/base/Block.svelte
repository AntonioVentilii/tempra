<script lang="ts">
	import Distractors from '#lib/components/ui/Distractors.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { BlockProps } from '#lib/types/look.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { formatClock } from '#lib/utils/time.utils.js';

	let {
		game,
		playing,
		hint,
		leftS,
		gameLeftS,
		ending,
		progress,
		points,
		distractors,
		onAbort,
		children
	}: BlockProps = $props();
</script>

<div class="flex min-h-[70vh] flex-col gap-2.5">
	<div class="flex items-baseline justify-between gap-2">
		<div class="font-display tnum text-4xl leading-none font-extrabold {ending ? 'text-warn' : ''}">
			{formatClock(leftS)}
		</div>
		<div class="font-display text-accent-2 text-lg font-bold tracking-[.08em] uppercase">
			{#if nonNullish(game)}
				{t({ locale: $localeStore, key: `game.${game}.name` as I18nKey })}
			{/if}
		</div>
		<div class="font-display tnum text-fg-2 text-2xl leading-none font-extrabold">
			{playing ? gameLeftS : ''}
		</div>
	</div>
	<div class="track">
		<i style="width: {progress * 100}%;"></i>
	</div>

	<div
		class="card relative flex min-h-[300px] flex-1 flex-col items-center justify-center gap-4 py-4"
	>
		{#if nonNullish(game)}
			{#if playing}
				{@render children()}
				<p class="hint">{hint}</p>
			{:else}
				<div class="flex flex-col gap-2.5 text-center">
					<h3 class="text-fg-2 text-base font-bold tracking-[.08em]">
						{t({ locale: $localeStore, key: 'session.next' })}
					</h3>
					<div class="stim text-accent">
						{t({ locale: $localeStore, key: `game.${game}.name` as I18nKey })}
					</div>
					<p class="hint">{hint}</p>
				</div>
			{/if}
		{/if}
		{#if distractors && playing}
			<Distractors />
		{/if}
	</div>

	<div class="flex items-center justify-between gap-2">
		<span class="text-fg-2 tnum">
			{t({ locale: $localeStore, key: 'session.points', values: { n: points } })}
		</span>
		<button class="btn btn-ghost" onclick={onAbort}>
			{t({ locale: $localeStore, key: 'session.abort' })}
		</button>
	</div>
</div>
