<script lang="ts">
	import Dot from '#lib/components/looks/essenziale/ui/Dot.svelte';
	import MetaLine from '#lib/components/looks/essenziale/ui/MetaLine.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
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
</script>

<section class="flex flex-col gap-6 pt-2" data-tid="squad-card">
	<MetaLine start={session.name} end={lastPublishedText({ at: updatedAt, locale: $localeStore })} />

	<div>
		<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.code.share' })}</p>
		<p
			class="font-display text-7xl leading-none font-extrabold tracking-[.06em]"
			data-tid="squad-code"
		>
			{session.code}
		</p>
	</div>

	<div class="flex flex-wrap items-center gap-x-6 gap-y-3">
		<TextButton
			label={t({ locale: $localeStore, key: 'coach.link.athletes' })}
			onclick={onCopyAthleteLink}
		/>
		{#if nonNullish(onCopyCoachLink)}
			<TextButton
				label={t({ locale: $localeStore, key: 'coach.link.copy' })}
				onclick={onCopyCoachLink}
			/>
		{/if}
		<span class="text-fg-2 flex items-center gap-2 text-sm sm:ml-auto">
			<Dot tone={realtimeLive ? 'live' : 'faint'} />
			{t({ locale: $localeStore, key: realtimeLive ? 'coach.realtime.on' : 'coach.realtime.off' })}
			<InfoTip
				label={t({ locale: $localeStore, key: 'coach.live' })}
				text={t({ locale: $localeStore, key: 'coach.live.hint' })}
			/>
		</span>
	</div>

	<TextButton
		label={t({ locale: $localeStore, key: 'coach.leave' })}
		data-tid="coach-leave"
		disabled={busy}
		onclick={onLeave}
	/>
</section>
