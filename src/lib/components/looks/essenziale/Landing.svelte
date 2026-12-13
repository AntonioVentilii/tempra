<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Fold from '#lib/components/looks/essenziale/ui/Fold.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { GAME_KEYS } from '#lib/types/config.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';

	const steps: I18nKey[] = ['home.how.1', 'home.how.2', 'home.how.3', 'home.how.4'];
</script>

<!-- The first screen: one huge line and the two ways in; how it works and the games wait below, folded. -->
<section class="flex min-h-[calc(100dvh-var(--shell-header))] flex-col">
	<div class="flex flex-1 flex-col justify-center gap-4 py-6">
		<Headline as="h1" text={t({ locale: $localeStore, key: 'home.title' })} />
		<p class="text-fg-2 max-w-prose">{t({ locale: $localeStore, key: 'home.lead' })}</p>
	</div>

	<a href="/coach" class="group flex items-center justify-between gap-4 py-4 no-underline">
		<span class="flex flex-col">
			<span class="font-display text-fg text-4xl leading-none font-extrabold">
				{t({ locale: $localeStore, key: 'home.coach.cta' })}
			</span>
			<span class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'home.coach.text' })}</span>
		</span>
		<span
			class="font-display text-fg text-4xl transition-transform group-hover:translate-x-2"
			aria-hidden="true"
		>
			→
		</span>
	</a>
	<ActionBar
		href="/athlete"
		label={t({ locale: $localeStore, key: 'home.athlete.cta' })}
		detail={t({ locale: $localeStore, key: 'home.athlete.text' })}
	/>
</section>

<section class="flex flex-col">
	<Fold title={t({ locale: $localeStore, key: 'home.how.title' })}>
		<ol class="flex flex-col gap-3">
			{#each steps as step, i (step)}
				<li class="flex items-baseline gap-4">
					<span class="font-display text-fg tnum w-5 shrink-0 text-3xl leading-none font-extrabold">
						{i + 1}
					</span>
					{t({ locale: $localeStore, key: step })}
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
					<dd class="m-0 mt-1 text-sm">
						{t({ locale: $localeStore, key: `game.${key}.about` as I18nKey })}
					</dd>
				</div>
			{/each}
		</dl>
	</Fold>
</section>
