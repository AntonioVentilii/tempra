<script lang="ts">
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

<div
	class="card card-accent flex flex-wrap items-start justify-between gap-3"
	data-tid="squad-card"
>
	<div>
		<span class="label">{t({ locale: $localeStore, key: 'coach.squad' })}</span>
		<div class="code" data-tid="squad-code">{session.code}</div>
		<span class="text-fg-2 text-sm">{session.name}</span>
		<p class="text-fg-2 mt-1 text-xs">{t({ locale: $localeStore, key: 'coach.code.share' })}</p>
	</div>
	<div class="flex flex-col items-end gap-1.5 text-right">
		<span class="flex items-center gap-2">
			<span class="badge {realtimeLive ? 'badge-ok' : 'badge-warn'}">
				{t({
					locale: $localeStore,
					key: realtimeLive ? 'coach.realtime.on' : 'coach.realtime.off'
				})}
			</span>
			<InfoTip
				label={t({ locale: $localeStore, key: 'coach.live' })}
				text={t({ locale: $localeStore, key: 'coach.live.hint' })}
			/>
		</span>
		{#if nonNullish(updatedAt)}
			<p class="text-fg-2 m-0 text-xs">
				{t({
					locale: $localeStore,
					key: 'coach.publish.last',
					values: { when: formatWhen(updatedAt, LOCALE_TAG[$localeStore]) }
				})}
			</p>
		{/if}
	</div>
	<div class="flex w-full flex-wrap gap-2">
		<button class="btn btn-ghost px-3 py-2 text-sm" onclick={onCopyAthleteLink}>
			{t({ locale: $localeStore, key: 'coach.link.athletes' })}
		</button>
		<button class="btn btn-ghost px-3 py-2 text-sm" onclick={onCopyCoachLink}>
			{t({ locale: $localeStore, key: 'coach.link.copy' })}
		</button>
		<button
			class="btn btn-ghost ml-auto px-3 py-2 text-sm"
			data-tid="coach-leave"
			onclick={onLeave}
		>
			{t({ locale: $localeStore, key: 'coach.leave' })}
		</button>
	</div>
</div>
