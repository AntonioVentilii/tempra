<script lang="ts">
	import Chip from '#lib/components/looks/spogliatoio/ui/Chip.svelte';
	import Live from '#lib/components/looks/spogliatoio/ui/Live.svelte';
	import Topbar from '#lib/components/looks/spogliatoio/ui/Topbar.svelte';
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

<!-- The top of the coach's room: the squad, its code for the athletes, live, the links to share. -->
<section class="flex flex-col gap-3" data-tid="squad-card">
	<Topbar title={session.name}>
		{#snippet sub()}
			{t({ locale: $localeStore, key: 'coach.code.share' })}
			<b class="text-fg tnum tracking-[.14em]" data-tid="squad-code">{session.code}</b>
		{/snippet}
		{#snippet end()}
			<InfoTip
				label={t({ locale: $localeStore, key: 'coach.live' })}
				text={t({ locale: $localeStore, key: 'coach.live.hint' })}
			/>
			<Live
				on={realtimeLive}
				label={t({
					locale: $localeStore,
					key: realtimeLive ? 'coach.realtime.on' : 'coach.realtime.off'
				})}
			/>
		{/snippet}
	</Topbar>
	{#if nonNullish(published)}
		<p class="text-fg-2 text-sm">{published}</p>
	{/if}
	<div class="flex flex-wrap items-center gap-2">
		<button class="cursor-pointer" onclick={onCopyAthleteLink}>
			<Chip>{t({ locale: $localeStore, key: 'coach.link.athletes' })}</Chip>
		</button>
		{#if nonNullish(onCopyCoachLink)}
			<button class="cursor-pointer" onclick={onCopyCoachLink}>
				<Chip>{t({ locale: $localeStore, key: 'coach.link.copy' })}</Chip>
			</button>
		{/if}
		<button
			class="text-fg-2 ml-auto cursor-pointer py-1 text-sm underline underline-offset-4"
			data-tid="coach-leave"
			onclick={onLeave}
		>
			{t({ locale: $localeStore, key: 'coach.leave' })}
		</button>
	</div>
</section>
