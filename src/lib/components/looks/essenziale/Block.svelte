<script lang="ts">
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import ProgressLine from '#lib/components/looks/essenziale/ui/ProgressLine.svelte';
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

<div class="flex min-h-[80dvh] flex-1 flex-col">
	<ProgressLine share={progress} label={t({ locale: $localeStore, key: 'athlete.block' })} />
	<div class="text-fg-2 flex items-center justify-between gap-4 py-2 text-sm">
		<button
			class="cursor-pointer px-2 py-1 text-3xl leading-none"
			aria-label={t({ locale: $localeStore, key: 'session.abort' })}
			onclick={onAbort}
		>
			×
		</button>
		<span class="tnum">
			{t({ locale: $localeStore, key: 'session.points', values: { n: points } })}
		</span>
		<span class="tnum flex gap-2">
			<span class:text-warn={ending}>{formatClock(leftS)}</span>
			{#if playing}
				<span class="opacity-60">{gameLeftS}</span>
			{/if}
		</span>
	</div>

	{#if nonNullish(game)}
		{#if playing}
			<p class="text-fg-2 text-center text-sm">{hint}</p>
			<div class="relative flex flex-1 flex-col items-center justify-center gap-6 py-4">
				{@render children()}
				{#if distractors}
					<Distractors />
				{/if}
			</div>
		{:else}
			<div class="bg-accent text-on-accent flex flex-1 flex-col justify-center gap-4 px-6 py-10">
				<p class="text-on-accent/50 text-sm tracking-[.2em] uppercase">
					{t({ locale: $localeStore, key: 'session.next' })}
				</p>
				<Headline as="h2" text={t({ locale: $localeStore, key: `game.${game}.name` as I18nKey })} />
				<p class="text-on-accent/70 text-xl">{hint}</p>
			</div>
		{/if}
	{/if}
</div>
