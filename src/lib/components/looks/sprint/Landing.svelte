<script lang="ts">
	import '#lib/components/looks/sprint/ui/slant.css';
	import GoButton from '#lib/components/looks/sprint/ui/GoButton.svelte';
	import { HOW_IT_WORKS } from '#lib/constants/home.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { GAME_KEYS } from '#lib/types/config.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';
</script>

<!-- The first screen: the line runs in huge and volt, then the two ways in at thumb height, the
     athlete's the volt start line, the coach's a slanted plate. -->
<section class="flex min-h-[calc(100dvh-var(--shell-header))] flex-col gap-5">
	<div class="flex flex-1 flex-col justify-center gap-4">
		<h1
			class="text-accent text-6xl sm:text-8xl"
			in:fly={{ x: -80, duration: motionMs(420), easing: cubicOut }}
		>
			{t({ locale: $localeStore, key: 'home.title' })}
		</h1>
		<p class="text-fg-2 max-w-prose text-lg">{t({ locale: $localeStore, key: 'home.lead' })}</p>
	</div>

	<div class="flex flex-col gap-3 pb-2">
		<div class="-mx-2 flex flex-col gap-2">
			<GoButton href="/athlete" label={t({ locale: $localeStore, key: 'home.athlete.cta' })} />
			<p class="text-fg-2 px-2 text-sm font-semibold">
				{t({ locale: $localeStore, key: 'home.athlete.text' })}
			</p>
		</div>
		<a href="/coach" class="slant slant-wide bg-bg-3 flex flex-col gap-1 px-6 py-4">
			<span class="heading text-2xl">
				{t({ locale: $localeStore, key: 'home.coach.cta' })}
			</span>
			<small class="text-fg-2 text-sm">
				{t({ locale: $localeStore, key: 'home.coach.text' })}
			</small>
		</a>
	</div>
</section>

<!-- How it works as lanes of a track: each step its lane, the number painted at the start. -->
<section class="flex flex-col gap-4">
	<h2 class="text-4xl">{t({ locale: $localeStore, key: 'home.how.title' })}</h2>
	<ol class="border-line flex flex-col border-t-2 border-dashed">
		{#each HOW_IT_WORKS as step, i (step)}
			<li class="border-line flex items-center gap-4 border-b-2 border-dashed py-3">
				<span class="heading text-accent w-8 shrink-0 text-4xl">{i + 1}</span>
				<span class="font-semibold">{t({ locale: $localeStore, key: step })}</span>
			</li>
		{/each}
	</ol>
</section>

<section class="flex flex-col gap-4">
	<h2 class="text-4xl">{t({ locale: $localeStore, key: 'home.games.title' })}</h2>
	<dl class="grid gap-3 sm:grid-cols-2">
		{#each GAME_KEYS as key (key)}
			<div class="bg-bg-2 border-accent flex flex-col gap-1 border-t-[3px] p-4">
				<dt class="heading text-3xl">
					{t({ locale: $localeStore, key: `game.${key}.name` as I18nKey })}
				</dt>
				<dd class="text-fg-2 text-sm">
					{t({ locale: $localeStore, key: `game.${key}.about` as I18nKey })}
				</dd>
			</div>
		{/each}
	</dl>
</section>
