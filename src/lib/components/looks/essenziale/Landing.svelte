<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Arrow from '#lib/components/looks/essenziale/ui/Arrow.svelte';
	import BigNumber from '#lib/components/looks/essenziale/ui/BigNumber.svelte';
	import Fold from '#lib/components/looks/essenziale/ui/Fold.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { HOW_IT_WORKS } from '#lib/constants/home.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { GAME_KEYS } from '#lib/types/config.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
</script>

<!-- The first screen holds only the line and the ways in; the explanations wait below, folded. -->
<section class="flex min-h-[calc(100dvh-var(--shell-header))] flex-col">
	<div class="flex flex-1 flex-col justify-center gap-4 py-6">
		<Headline as="h1" text={t({ locale: $localeStore, key: 'home.title' })} />
		<p class="text-fg-2 max-w-prose">{t({ locale: $localeStore, key: 'home.lead' })}</p>
	</div>

	<!-- The coach is the quieter way in: most visitors are athletes. -->
	<a href="/coach" class="group font-display flex items-center justify-between gap-4 py-4 text-4xl">
		<span class="flex flex-col">
			<span class="leading-none font-extrabold">
				{t({ locale: $localeStore, key: 'home.coach.cta' })}
			</span>
			<span class="text-fg-2 font-body text-sm">
				{t({ locale: $localeStore, key: 'home.coach.text' })}
			</span>
		</span>
		<Arrow />
	</a>
	<ActionBar
		href="/athlete"
		label={t({ locale: $localeStore, key: 'home.athlete.cta' })}
		detail={t({ locale: $localeStore, key: 'home.athlete.text' })}
	/>
</section>

<section>
	<Fold title={t({ locale: $localeStore, key: 'home.how.title' })}>
		<ol class="flex flex-col gap-3">
			{#each HOW_IT_WORKS as step, i (step)}
				<li class="text-fg grid grid-cols-[--spacing(8)_1fr] items-baseline gap-2">
					<BigNumber value={i + 1} size="mid" />
					<span class="text-fg-2">{t({ locale: $localeStore, key: step })}</span>
				</li>
			{/each}
		</ol>
	</Fold>
	<Fold title={t({ locale: $localeStore, key: 'home.games.title' })}>
		<dl class="grid gap-5 sm:grid-cols-2">
			{#each GAME_KEYS as key (key)}
				<div>
					<dt class="font-display text-fg text-2xl leading-none font-extrabold">
						{t({ locale: $localeStore, key: `game.${key}.name` as I18nKey })}
					</dt>
					<dd class="mt-1 text-sm">
						{t({ locale: $localeStore, key: `game.${key}.about` as I18nKey })}
					</dd>
				</div>
			{/each}
		</dl>
	</Fold>
</section>
