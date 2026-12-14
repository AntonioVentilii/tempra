<script lang="ts">
	import Tempo from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import { HOW_IT_WORKS } from '#lib/constants/home.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { GAME_KEYS } from '#lib/types/config.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
</script>

<!-- The first screen: Tempo runs above the line in volt, then the two ways in at
     thumb height, the athlete's a volt key that presses down, the coach's quieter. -->
<section class="flex min-h-[calc(100dvh-var(--shell-header))] flex-col gap-5">
	<div class="flex flex-1 flex-col items-center justify-center gap-4 text-center">
		<Tempo mood="run" size={150} />
		<h1 class="text-accent text-5xl sm:text-7xl">
			{t({ locale: $localeStore, key: 'home.title' })}
		</h1>
		<p class="text-fg-2 max-w-prose">{t({ locale: $localeStore, key: 'home.lead' })}</p>
	</div>

	<div class="flex flex-col gap-3 pb-2">
		<a
			href="/athlete"
			class="bg-accent text-on-accent flex items-center justify-between gap-4 rounded-2xl px-6 py-5 shadow-[0_6px_0_color-mix(in_srgb,var(--accent)_55%,var(--bg))] transition-[translate,box-shadow] active:translate-y-1.5 active:shadow-none"
		>
			<span class="flex flex-col gap-1">
				<span class="heading text-4xl">
					{t({ locale: $localeStore, key: 'home.athlete.cta' })}
				</span>
				<small class="text-sm font-semibold">
					{t({ locale: $localeStore, key: 'home.athlete.text' })}
				</small>
			</span>
			<svg viewBox="0 0 40 40" class="size-10 shrink-0" aria-hidden="true">
				<path
					d="M13 8 L33 20 L13 32 Z"
					fill="currentColor"
					stroke="currentColor"
					stroke-width="5"
					stroke-linejoin="round"
				/>
			</svg>
		</a>
		<a
			href="/coach"
			class="bg-bg-2 border-line flex flex-col gap-1 rounded-2xl border-2 px-6 py-4 transition-transform active:translate-y-1"
		>
			<span class="heading text-2xl">
				{t({ locale: $localeStore, key: 'home.coach.cta' })}
			</span>
			<small class="text-fg-2 text-sm">
				{t({ locale: $localeStore, key: 'home.coach.text' })}
			</small>
		</a>
	</div>
</section>

<!-- How it works as a track: each step a volt bib on one lane. -->
<section class="flex flex-col gap-4">
	<h2 class="text-4xl">{t({ locale: $localeStore, key: 'home.how.title' })}</h2>
	<ol class="relative flex flex-col gap-3">
		<span aria-hidden="true" class="bg-line absolute inset-y-4 left-[1.375rem] w-1 rounded-full"
		></span>
		{#each HOW_IT_WORKS as step, i (step)}
			<li class="relative flex items-center gap-4">
				<span
					class="bg-accent text-on-accent heading grid size-12 shrink-0 place-items-center rounded-xl text-2xl"
				>
					{i + 1}
				</span>
				<span class="bg-bg-2 flex-1 rounded-2xl px-4 py-3 font-semibold">
					{t({ locale: $localeStore, key: step })}
				</span>
			</li>
		{/each}
	</ol>
</section>

<section class="flex flex-col gap-4">
	<h2 class="text-4xl">{t({ locale: $localeStore, key: 'home.games.title' })}</h2>
	<dl class="grid gap-3 sm:grid-cols-2">
		{#each GAME_KEYS as key (key)}
			<div class="bg-bg-2 flex flex-col gap-1 rounded-2xl p-4">
				<dt class="heading text-accent text-3xl">
					{t({ locale: $localeStore, key: `game.${key}.name` as I18nKey })}
				</dt>
				<dd class="text-fg-2 text-sm">
					{t({ locale: $localeStore, key: `game.${key}.about` as I18nKey })}
				</dd>
			</div>
		{/each}
	</dl>
</section>
