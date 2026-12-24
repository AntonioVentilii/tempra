<script lang="ts">
	import '#lib/components/looks/sprint/ui/slant.css';
	import Bib from '#lib/components/looks/sprint/ui/Bib.svelte';
	import Chip from '#lib/components/looks/sprint/ui/Chip.svelte';
	import GoButton from '#lib/components/looks/sprint/ui/GoButton.svelte';
	import LiveDot from '#lib/components/looks/sprint/ui/LiveDot.svelte';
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
		busy,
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
				<LiveDot on={realtimeLive} />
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

	<Bib band={t({ locale: $localeStore, key: 'coach.code.share' })} class="-rotate-2">
		<p class="heading tnum pt-1 text-7xl leading-none tracking-[.12em]" data-tid="squad-code">
			{session.code}
		</p>
	</Bib>

	<div class="-mx-2 flex flex-col gap-3">
		<GoButton
			label={t({ locale: $localeStore, key: 'coach.link.athletes' })}
			onclick={onCopyAthleteLink}
		/>
		{#if nonNullish(onCopyCoachLink)}
			<button
				class="slant slant-wide heading bg-bg-3 mx-2 cursor-pointer px-6 py-3 text-xl"
				onclick={onCopyCoachLink}
			>
				<span class="inline-block">
					{t({ locale: $localeStore, key: 'coach.link.copy' })}
				</span>
			</button>
		{/if}
	</div>

	<button
		class="text-fg-2 hover:text-fg cursor-pointer self-start text-sm font-semibold underline underline-offset-4"
		data-tid="coach-leave"
		disabled={busy}
		onclick={onLeave}
	>
		{t({ locale: $localeStore, key: 'coach.leave' })}
	</button>
</section>
