<script lang="ts">
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import Thread from '#lib/components/looks/spogliatoio/ui/Thread.svelte';
	import Typed from '#lib/components/looks/spogliatoio/ui/Typed.svelte';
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

<!-- A block is the athlete's reply. Between games Tempra types the next one into the room; while
     it is played the room steps aside: stop, the game, the clock, the block filling up in volt as it goes (as in the prototype). -->
<div class="flex min-h-[calc(100dvh-var(--shell-header))] flex-col gap-3 pb-4">
	<div class="flex items-center gap-3 pt-1">
		<button
			class="bg-bg-2 text-fg-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-2xl leading-none"
			aria-label={t({ locale: $localeStore, key: 'session.abort' })}
			onclick={onAbort}
		>
			×
		</button>
		<span class="bg-bg-2 text-fg-2 tnum rounded-full px-3 py-1.5 text-sm font-semibold">
			{t({ locale: $localeStore, key: 'session.points', values: { n: points } })}
		</span>
		<span class={['heading tnum ml-auto text-3xl leading-none', { 'text-warn': ending }]}>
			{formatClock(leftS)}
		</span>
	</div>
	<div
		class="bg-bg-2 h-1 overflow-hidden rounded-full"
		role="progressbar"
		aria-label={t({ locale: $localeStore, key: 'athlete.block' })}
		aria-valuemin={0}
		aria-valuemax={100}
		aria-valuenow={Math.round(progress * 100)}
	>
		<i class="bg-accent block h-full rounded-full" style:width="{progress * 100}%"></i>
	</div>

	{#if nonNullish(game)}
		{#if playing}
			<div class="flex items-baseline justify-between gap-3 px-1">
				<span class="heading text-fg-2 text-xl">
					{t({ locale: $localeStore, key: `game.${game}.name` as I18nKey })}
				</span>
				<span class="text-fg-2 tnum text-sm">{gameLeftS}</span>
			</div>
			<p class="text-fg-2 text-center text-sm">{hint}</p>
			<div class="relative flex flex-1 flex-col items-center justify-center gap-6">
				{@render children()}
				{#if distractors}
					<Distractors />
				{/if}
			</div>
		{:else}
			<Thread>
				{#key game}
					<Message from="app" who={t({ locale: $localeStore, key: 'session.next' })}>
						<Typed>
							<h2 class="text-accent text-5xl leading-[.95]">
								{t({ locale: $localeStore, key: `game.${game}.name` as I18nKey })}
							</h2>
							<p class="mt-1.5 text-lg leading-snug">{hint}</p>
						</Typed>
					</Message>
				{/key}
			</Thread>
		{/if}
	{/if}
</div>
