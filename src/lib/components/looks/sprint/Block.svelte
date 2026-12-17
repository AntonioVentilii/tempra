<script lang="ts">
	import '#lib/components/looks/sprint/ui/slant.css';
	import Countdown from '#lib/components/looks/sprint/Countdown.svelte';
	import TrackBar from '#lib/components/looks/sprint/ui/TrackBar.svelte';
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

<!-- The frame of a block, a race: stop, the clock and the points big on top, the block as a volt
     run on a striped track. Between games the next one is named over a 3, 2, 1, go. -->
<div class="flex min-h-[80dvh] flex-1 flex-col gap-3 pb-4">
	<div class="grid grid-cols-[auto_1fr_auto] items-center gap-3 pt-2">
		<button
			class="slant bg-bg-3 text-fg-2 grid size-10 cursor-pointer place-items-center text-xl"
			aria-label={t({ locale: $localeStore, key: 'session.abort' })}
			onclick={onAbort}
		>
			<span aria-hidden="true">✕</span>
		</button>
		<p class="heading tnum flex items-baseline gap-2 text-5xl leading-none">
			<span class={{ 'text-warn': ending }}>{formatClock(leftS)}</span>
			{#if playing}
				<span class="text-fg-2 text-2xl">{gameLeftS}</span>
			{/if}
		</p>
		<p class="heading tnum text-accent text-2xl">
			{t({ locale: $localeStore, key: 'session.points', values: { n: points } })}
		</p>
	</div>
	<TrackBar share={progress} label={t({ locale: $localeStore, key: 'athlete.block' })} />

	{#if nonNullish(game)}
		{#if playing}
			<p class="text-fg-2 text-center text-sm font-semibold">{hint}</p>
			<div class="relative flex flex-1 flex-col items-center justify-center py-2">
				{@render children()}
				{#if distractors}
					<Distractors />
				{/if}
			</div>
		{:else}
			<div class="go-glow flex flex-1 flex-col items-center justify-center gap-4 text-center">
				<p class="label">{t({ locale: $localeStore, key: 'session.next' })}</p>
				<h2 class="text-accent text-6xl">
					{t({ locale: $localeStore, key: `game.${game}.name` as I18nKey })}
				</h2>
				<p class="text-fg-2 max-w-xs text-lg font-semibold">{hint}</p>
				<Countdown go={t({ locale: $localeStore, key: 'session.go' })} />
			</div>
		{/if}
	{/if}
</div>

<style>
	.go-glow {
		background: radial-gradient(
			circle at 50% 70%,
			color-mix(in srgb, var(--accent) 13%, transparent),
			transparent 60%
		);
	}
</style>
