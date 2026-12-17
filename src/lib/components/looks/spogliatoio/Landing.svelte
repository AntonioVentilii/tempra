<script lang="ts">
	import Composer from '#lib/components/looks/spogliatoio/ui/Composer.svelte';
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import Room from '#lib/components/looks/spogliatoio/ui/Room.svelte';
	import Send from '#lib/components/looks/spogliatoio/ui/Send.svelte';
	import Thread from '#lib/components/looks/spogliatoio/ui/Thread.svelte';
	import { HOW_IT_WORKS } from '#lib/constants/home.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { GAME_KEYS } from '#lib/types/config.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
</script>

<!-- The first screen is the room's door: Tempra says what it is for, the athlete's way in is the
     send button, the coach's a quieter reply under it. -->
<Room>
	<Thread>
		<Message from="app">
			<h1 class="text-accent text-[2.6rem] leading-[.95]">
				{t({ locale: $localeStore, key: 'home.title' })}
			</h1>
		</Message>
		<Message from="app">
			<p class="text-lg leading-snug">{t({ locale: $localeStore, key: 'home.lead' })}</p>
		</Message>
	</Thread>
	<Composer>
		<p class="text-fg-2 px-1 text-sm">{t({ locale: $localeStore, key: 'home.athlete.text' })}</p>
		<Send href="/athlete" label={t({ locale: $localeStore, key: 'home.athlete.cta' })} />
		<a href="/coach" class="bg-bg-3 flex flex-col gap-0.5 rounded-[22px] px-5 py-3">
			<span class="heading text-xl">{t({ locale: $localeStore, key: 'home.coach.cta' })}</span>
			<small class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'home.coach.text' })}</small>
		</a>
	</Composer>
</Room>

<!-- What happens next, told by Tempra: how it works, then the games. -->
<section class="flex flex-col gap-3">
	<Message from="app">
		<h2 class="text-3xl">{t({ locale: $localeStore, key: 'home.how.title' })}</h2>
		<ol class="mt-2 flex flex-col gap-2">
			{#each HOW_IT_WORKS as step, i (step)}
				<li class="flex items-baseline gap-3">
					<span class="heading text-accent tnum text-2xl">{i + 1}</span>
					<span>{t({ locale: $localeStore, key: step })}</span>
				</li>
			{/each}
		</ol>
	</Message>
	<Message from="app">
		<h2 class="text-3xl">{t({ locale: $localeStore, key: 'home.games.title' })}</h2>
		<dl class="mt-2 flex flex-col gap-2.5">
			{#each GAME_KEYS as key (key)}
				<div>
					<dt class="heading text-accent text-2xl leading-none">
						{t({ locale: $localeStore, key: `game.${key}.name` as I18nKey })}
					</dt>
					<dd class="text-fg-2 text-sm">
						{t({ locale: $localeStore, key: `game.${key}.about` as I18nKey })}
					</dd>
				</div>
			{/each}
		</dl>
	</Message>
</section>
