<script lang="ts">
	import Star from '#lib/components/looks/gioco/ui/Star.svelte';
	import Tempo from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import Distractors from '#lib/components/ui/Distractors.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { BlockProps } from '#lib/types/look.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { formatClock } from '#lib/utils/time.utils.js';
	import { backOut } from 'svelte/easing';
	import { scale } from 'svelte/transition';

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

	const CHIP = 'bg-bg-2 border-line tnum flex items-center gap-1.5 rounded-xl border px-3 py-1.5';
</script>

<!-- The frame of a block: stop, the block draining as a volt bar, the clock; points under it.
     Between games the next one is announced big, with Tempo running on the spot. -->
<div class="flex min-h-[80dvh] flex-1 flex-col gap-3 pb-4">
	<div class="flex items-center gap-3">
		<button
			class="bg-bg-3 grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl"
			aria-label={t({ locale: $localeStore, key: 'session.abort' })}
			onclick={onAbort}
		>
			<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
				<path
					d="M5 5 L15 15 M15 5 L5 15"
					stroke="currentColor"
					stroke-width="3"
					stroke-linecap="round"
				/>
			</svg>
		</button>
		<div
			class="bg-bg-3 h-3 flex-1 overflow-hidden rounded-full"
			role="progressbar"
			aria-label={t({ locale: $localeStore, key: 'athlete.block' })}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(progress * 100)}
		>
			<i class="bg-accent block h-full rounded-full" style:width="{(1 - progress) * 100}%"></i>
		</div>
		<span class={[CHIP, 'font-semibold', { 'text-warn': ending }]}>{formatClock(leftS)}</span>
	</div>

	<div class="flex items-center justify-between text-sm font-semibold">
		<span class={CHIP}>
			<Star on size={18} />
			{t({ locale: $localeStore, key: 'session.points', values: { n: points } })}
		</span>
		{#if playing}
			<span class="text-fg-2 tnum">{gameLeftS}</span>
		{/if}
	</div>

	{#if nonNullish(game) && playing}
		<p class="text-fg-2 text-center text-sm font-semibold">{hint}</p>
		<div class="relative flex flex-1 flex-col items-center justify-center gap-6 py-2">
			{@render children()}
			{#if distractors}
				<Distractors />
			{/if}
		</div>
	{:else if nonNullish(game)}
		<div class="flex flex-1 flex-col items-center justify-center gap-4 px-2 text-center">
			<p class="label">{t({ locale: $localeStore, key: 'session.next' })}</p>
			{#key game}
				<h2
					class="text-accent text-6xl leading-none"
					in:scale={{ start: 0.5, duration: motionMs(500), easing: backOut }}
				>
					{t({ locale: $localeStore, key: `game.${game}.name` as I18nKey })}
				</h2>
			{/key}
			<p class="max-w-xs text-xl font-semibold">{hint}</p>
			<Tempo mood="run" size={110} />
		</div>
	{/if}
</div>
