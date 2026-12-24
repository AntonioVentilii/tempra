<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Dot from '#lib/components/looks/essenziale/ui/Dot.svelte';
	import Fold from '#lib/components/looks/essenziale/ui/Fold.svelte';
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import MetaLine from '#lib/components/looks/essenziale/ui/MetaLine.svelte';
	import { RECENT_BLOCKS } from '#lib/components/looks/essenziale/ui/recent.js';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import { ATHLETE_NAME_MAX } from '#lib/constants/config.constants.js';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHomeProps } from '#lib/types/look.js';
	import { blockInfo } from '#lib/utils/block-info.utils.js';
	import { blockLengthS } from '#lib/utils/block.utils.js';
	import { formatPercent } from '#lib/utils/format.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { formatDuration, formatWhen } from '#lib/utils/time.utils.js';
	import { untrack } from 'svelte';

	let {
		squad,
		name,
		realtimeLive,
		pending,
		history,
		onRename,
		onStart,
		onLeave
	}: AthleteHomeProps = $props();

	let nameInput = $state(untrack(() => name));
</script>

<div class="flex flex-1 flex-col" data-tid="athlete-home">
	<MetaLine start={squad.name} end={nameInput} />

	<div class="flex flex-1 flex-col justify-center gap-5 py-10">
		<Headline as="h2" text={t({ locale: $localeStore, key: 'athlete.ready' })} />
		<p class="text-fg-2 flex flex-wrap items-center gap-x-2 text-lg" data-tid="athlete-kpis">
			<span>
				{t({ locale: $localeStore, key: 'athlete.difficulty' })}
				<b class="tnum font-semibold" data-kpi-value>{squad.config.difficulty}</b>
			</span>
			<span aria-hidden="true">·</span>
			<span class="tnum">{formatDuration(blockLengthS(squad.config))}</span>
			<InfoTip {...blockInfo({ squad, locale: $localeStore })} />
		</p>
		{#if squad.config.message.length > 0}
			<p class="flex max-w-xs items-baseline gap-2.5 text-lg" data-tid="coach-message">
				<Dot tone="volt" />
				<span>
					<span class="sr-only">{t({ locale: $localeStore, key: 'athlete.coach.message' })}:</span>
					«{squad.config.message}»
				</span>
			</p>
		{/if}
		<p class="text-fg-2 flex flex-wrap items-center gap-2 text-xs">
			<Dot tone={realtimeLive ? 'ok' : 'warn'} />
			{t({
				locale: $localeStore,
				key: realtimeLive ? 'athlete.realtime.on' : 'athlete.realtime.off'
			})}
			{#if pending > 0}
				<span aria-hidden="true">·</span>
				{t({ locale: $localeStore, key: 'athlete.outbox', values: { n: pending } })}
			{/if}
		</p>
	</div>

	<ActionBar
		label={t({ locale: $localeStore, key: 'athlete.start' })}
		data-tid="start-block"
		onclick={() => onStart(nameInput)}
		disabled={nameInput.trim().length === 0}
	/>

	<div class="flex flex-col gap-6 py-8">
		<Field
			id="athlete-name"
			kind="text"
			label={t({ locale: $localeStore, key: 'join.name' })}
			maxlength={ATHLETE_NAME_MAX}
			bind:value={nameInput}
			onchange={() => onRename(nameInput)}
		/>
		<p class="text-fg-2 flex items-baseline gap-2 text-sm">
			{t({ locale: $localeStore, key: 'athlete.squad' })}
			<span class="text-fg tnum tracking-[.12em]" data-tid="squad-code">{squad.code}</span>
		</p>

		{#if history.length > 0}
			<div data-tid="athlete-history">
				<Fold title={t({ locale: $localeStore, key: 'athlete.history' })}>
					<table class="tnum text-fg w-full border-collapse text-sm">
						<thead>
							<tr class="text-fg-2 text-left text-xs tracking-[.14em] uppercase">
								<th class="py-2 font-semibold">
									{t({ locale: $localeStore, key: 'coach.results.when' })}
								</th>
								<th class="px-2 py-2 text-right font-semibold">
									{t({ locale: $localeStore, key: 'summary.accuracy' })}
								</th>
								<th class="px-2 py-2 text-right font-semibold">
									{t({ locale: $localeStore, key: 'summary.index' })}
								</th>
							</tr>
						</thead>
						<tbody>
							{#each history.slice(0, RECENT_BLOCKS) as row (row.at)}
								<tr class="border-fg/10 border-t">
									<td class="text-fg-2 py-3">
										{formatWhen({ iso: row.at, locale: LOCALE_TAG[$localeStore] })}
									</td>
									<td class="px-2 py-3 text-right">{formatPercent(row.accuracy)}</td>
									<td class="font-display py-3 text-right text-2xl font-extrabold">{row.index}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</Fold>
			</div>
		{/if}

		<TextButton
			label={t({ locale: $localeStore, key: 'join.leave' })}
			data-tid="leave-squad"
			onclick={onLeave}
		/>
	</div>
</div>
