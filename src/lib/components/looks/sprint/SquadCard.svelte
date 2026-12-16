<script lang="ts">
	import Chip from '#lib/components/looks/sprint/ui/Chip.svelte';
	import GoButton from '#lib/components/looks/sprint/ui/GoButton.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadCardProps } from '#lib/types/look.js';
	import { lastPublishedText } from '#lib/utils/config.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let {
		session,
		realtimeLive,
		updatedAt,
		onCopyAthleteLink,
		onCopyCoachLink,
		onLeave
	}: SquadCardProps = $props();

	const published = $derived(lastPublishedText({ at: updatedAt, locale: $localeStore }));
</script>

<!-- The squad's name, live or not, then its code printed like a race bib: the one thing athletes
     need from the coach; the links to share it under it. -->
<section class="flex flex-col gap-4 pt-2" data-tid="squad-card">
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0">
			<p class="label">{t({ locale: $localeStore, key: 'coach.squad' })}</p>
			<p class="heading truncate text-5xl">{session.name}</p>
			{#if nonNullish(published)}
				<p class="text-fg-2 mt-1 text-sm">{published}</p>
			{/if}
		</div>
		<p class="flex shrink-0 items-center gap-2 text-sm font-semibold">
			<Chip>
				<i class={['size-2.5 rounded-full', realtimeLive ? 'live bg-bad' : 'bg-fg-2']}></i>
				{t({
					locale: $localeStore,
					key: realtimeLive ? 'coach.realtime.on' : 'coach.realtime.off'
				})}
			</Chip>
			<InfoTip
				label={t({ locale: $localeStore, key: 'coach.live' })}
				text={t({ locale: $localeStore, key: 'coach.live.hint' })}
			/>
		</p>
	</div>

	<div class="bib bg-fg text-on-accent relative -rotate-2 pb-3 text-center">
		<p class="heading bg-accent px-3 pt-2 pb-1.5 text-lg tracking-[.14em]">
			{t({ locale: $localeStore, key: 'coach.code.share' })}
		</p>
		<p class="heading tnum text-7xl leading-none tracking-[.12em]" data-tid="squad-code">
			{session.code}
		</p>
	</div>

	<div class="-mx-2 flex flex-col gap-3">
		<GoButton
			label={t({ locale: $localeStore, key: 'coach.link.athletes' })}
			onclick={onCopyAthleteLink}
		/>
		{#if nonNullish(onCopyCoachLink)}
			<button
				class="heading bg-bg-3 mx-2 -skew-x-6 cursor-pointer px-6 py-3 text-xl"
				onclick={onCopyCoachLink}
			>
				<span class="inline-block skew-x-6">
					{t({ locale: $localeStore, key: 'coach.link.copy' })}
				</span>
			</button>
		{/if}
	</div>

	<button
		class="text-fg-2 hover:text-fg cursor-pointer self-start text-sm font-semibold underline underline-offset-4"
		data-tid="coach-leave"
		onclick={onLeave}
	>
		{t({ locale: $localeStore, key: 'coach.leave' })}
	</button>
</section>

<style>
	.live {
		animation: blink 1s steps(2) infinite;
	}

	@keyframes blink {
		50% {
			opacity: 0.2;
		}
	}

	.bib {
		clip-path: polygon(2% 0, 100% 0, 98% 100%, 0 100%);
	}
</style>
