<script lang="ts">
	import Dot from '#lib/components/looks/essenziale/ui/Dot.svelte';
	import MetaLine from '#lib/components/looks/essenziale/ui/MetaLine.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadCardProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { formatWhen } from '#lib/utils/time.utils.js';

	let {
		session,
		realtimeLive,
		updatedAt,
		onCopyAthleteLink,
		onCopyCoachLink,
		onLeave
	}: SquadCardProps = $props();
</script>

<section class="flex flex-col gap-6 pt-2" data-tid="squad-card">
	<MetaLine
		start={session.name}
		end={nonNullish(updatedAt)
			? t({
					locale: $localeStore,
					key: 'coach.publish.last',
					values: { when: formatWhen(updatedAt, LOCALE_TAG[$localeStore]) }
				})
			: undefined}
	/>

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
		<TextButton onclick={onCopyAthleteLink}>
			{t({ locale: $localeStore, key: 'coach.link.athletes' })}
		</TextButton>
		<TextButton onclick={onCopyCoachLink}>
			{t({ locale: $localeStore, key: 'coach.link.copy' })}
		</TextButton>
		<span class="text-fg-2 flex items-center gap-2 text-sm sm:ml-auto">
			<Dot tone={realtimeLive ? 'volt' : 'faint'} pulse={realtimeLive} />
			{t({ locale: $localeStore, key: realtimeLive ? 'coach.realtime.on' : 'coach.realtime.off' })}
			<InfoTip
				label={t({ locale: $localeStore, key: 'coach.live' })}
				text={t({ locale: $localeStore, key: 'coach.live.hint' })}
			/>
		</span>
	</div>

	<TextButton class="text-fg-2 self-start" data-tid="coach-leave" onclick={onLeave}>
		{t({ locale: $localeStore, key: 'coach.leave' })}
	</TextButton>
</section>
