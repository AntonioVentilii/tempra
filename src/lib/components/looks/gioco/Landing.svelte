<script lang="ts">
	import Tempo from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import { HOW_IT_WORKS } from '#lib/constants/home.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { GAME_KEYS } from '#lib/types/config.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
</script>

<!-- Tempo runs in, the line, then the two ways in: the athlete's in volt, the coach's quieter. -->
<section class="flex flex-col items-center gap-5 pt-4 text-center">
	<Tempo mood="run" size={150} />
	<h1 class="text-accent text-5xl sm:text-7xl">
		{t({ locale: $localeStore, key: 'home.title' })}
	</h1>
	<p class="text-fg-2 max-w-prose">{t({ locale: $localeStore, key: 'home.lead' })}</p>

	<a
		href="/athlete"
		class="bg-accent text-on-accent flex w-full flex-col gap-1 rounded-2xl px-6 py-5 shadow-[0_6px_0_color-mix(in_srgb,var(--accent)_55%,var(--bg))] transition-transform active:translate-y-1 active:shadow-none"
	>
		<span class="font-display text-4xl leading-none font-extrabold uppercase italic">
			{t({ locale: $localeStore, key: 'home.athlete.cta' })}
		</span>
		<small class="text-sm font-semibold">
			{t({ locale: $localeStore, key: 'home.athlete.text' })}
		</small>
	</a>
	<a
		href="/coach"
		class="border-line flex w-full flex-col gap-1 rounded-2xl border-2 px-6 py-4 transition-transform active:translate-y-1"
	>
		<span class="font-display text-2xl leading-none font-extrabold uppercase italic">
			{t({ locale: $localeStore, key: 'home.coach.cta' })}
		</span>
		<small class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'home.coach.text' })}</small>
	</a>
</section>

<section class="flex flex-col gap-4">
	<h2 class="text-3xl">{t({ locale: $localeStore, key: 'home.how.title' })}</h2>
	<ol class="flex flex-col gap-3">
		{#each HOW_IT_WORKS as step, i (step)}
			<li class="bg-bg-2 flex items-center gap-3 rounded-2xl p-3">
				<span
					class="bg-accent text-on-accent font-display grid size-9 shrink-0 place-items-center rounded-xl text-xl font-extrabold italic"
				>
					{i + 1}
				</span>
				<span>{t({ locale: $localeStore, key: step })}</span>
			</li>
		{/each}
	</ol>
</section>

<section class="flex flex-col gap-4 pb-6">
	<h2 class="text-3xl">{t({ locale: $localeStore, key: 'home.games.title' })}</h2>
	<dl class="grid gap-3 sm:grid-cols-2">
		{#each GAME_KEYS as key (key)}
			<div class="bg-bg-2 rounded-2xl p-4">
				<dt class="font-display text-accent text-2xl leading-none font-extrabold uppercase italic">
					{t({ locale: $localeStore, key: `game.${key}.name` as I18nKey })}
				</dt>
				<dd class="text-fg-2 mt-1 text-sm">
					{t({ locale: $localeStore, key: `game.${key}.about` as I18nKey })}
				</dd>
			</div>
		{/each}
	</dl>
</section>
