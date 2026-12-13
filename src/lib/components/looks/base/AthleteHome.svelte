<script lang="ts">
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import Kpi from '#lib/components/ui/Kpi.svelte';
	import { ATHLETE_NAME_MAX } from '#lib/constants/config.constants.js';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHomeProps } from '#lib/types/look.js';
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

<div class="card card-accent flex flex-col gap-3" data-tid="athlete-home">
	<div class="flex flex-wrap items-end gap-2.5">
		<div class="min-w-0 flex-1 basis-40">
			<label class="label" for="athlete-name">
				{t({ locale: $localeStore, key: 'join.name' })}
			</label>
			<input
				id="athlete-name"
				class="input"
				type="text"
				maxlength={ATHLETE_NAME_MAX}
				bind:value={nameInput}
				onchange={() => onRename(nameInput)}
			/>
		</div>
		<div>
			<span class="label">{t({ locale: $localeStore, key: 'athlete.squad' })}</span>
			<div class="code" data-tid="squad-code">{squad.code}</div>
			<span class="text-fg-2 text-xs">{squad.name}</span>
		</div>
	</div>
	<div class="grid grid-cols-3 gap-2.5" data-tid="athlete-kpis">
		<Kpi
			value={squad.config.difficulty}
			label={t({ locale: $localeStore, key: 'athlete.difficulty' })}
		/>
		<Kpi
			value={formatDuration(squad.config.block_duration_s)}
			label={t({ locale: $localeStore, key: 'athlete.block' })}
		/>
		<Kpi
			value={squad.config.games.length}
			label={t({ locale: $localeStore, key: 'athlete.games' })}
		/>
	</div>
	{#if squad.config.message.length > 0}
		<p class="text-sm" data-tid="coach-message">
			<span class="text-fg-2">{t({ locale: $localeStore, key: 'athlete.coach.message' })}:</span>
			“{squad.config.message}”
		</p>
	{/if}
	<p class="text-fg-2 flex flex-wrap items-center gap-2 text-xs">
		<span class="badge {realtimeLive ? 'badge-ok' : 'badge-warn'}">
			{t({
				locale: $localeStore,
				key: realtimeLive ? 'athlete.realtime.on' : 'athlete.realtime.off'
			})}
		</span>
		<InfoTip
			label={t({ locale: $localeStore, key: 'athlete.block' })}
			text={t({
				locale: $localeStore,
				key: 'athlete.info',
				values: {
					pressure: t({
						locale: $localeStore,
						key: squad.config.time_pressure ? 'athlete.yes' : 'athlete.no'
					}),
					when: formatWhen(squad.updated_at, LOCALE_TAG[$localeStore])
				}
			})}
		/>
		{#if pending > 0}
			<span class="badge badge-warn">
				{t({ locale: $localeStore, key: 'athlete.outbox', values: { n: pending } })}
			</span>
		{/if}
	</p>
</div>

<button
	class="btn btn-primary btn-big"
	data-tid="start-block"
	onclick={() => onStart(nameInput)}
	disabled={nameInput.trim().length === 0}
>
	{t({ locale: $localeStore, key: 'athlete.start' })}
</button>

{#if history.length > 0}
	<details class="card" data-tid="athlete-history">
		<summary
			class="font-display text-fg-2 cursor-pointer text-base font-extrabold tracking-[.08em] uppercase italic"
		>
			{t({ locale: $localeStore, key: 'athlete.history' })}
		</summary>
		<div class="mt-2 overflow-x-auto">
			<table class="tnum w-full border-collapse text-sm">
				<thead>
					<tr class="text-fg-2 text-left text-xs tracking-[.06em] uppercase">
						<th class="border-line border-b px-1.5 py-2">
							{t({ locale: $localeStore, key: 'coach.results.when' })}
						</th>
						<th class="border-line border-b px-1.5 py-2">
							{t({ locale: $localeStore, key: 'coach.results.diff' })}
						</th>
						<th class="border-line border-b px-1.5 py-2 text-right">
							{t({ locale: $localeStore, key: 'summary.score' })}
						</th>
						<th class="border-line border-b px-1.5 py-2 text-right">
							{t({ locale: $localeStore, key: 'summary.accuracy' })}
						</th>
						<th class="border-line border-b px-1.5 py-2 text-right">
							{t({ locale: $localeStore, key: 'summary.index' })}
						</th>
					</tr>
				</thead>
				<tbody>
					{#each history as row (row.at)}
						<tr>
							<td class="border-line border-b px-1.5 py-2">
								{formatWhen(row.at, LOCALE_TAG[$localeStore])}
							</td>
							<td class="border-line border-b px-1.5 py-2">{row.difficulty}</td>
							<td class="border-line border-b px-1.5 py-2 text-right">{row.score}</td>
							<td class="border-line border-b px-1.5 py-2 text-right">
								{Math.round(row.accuracy * 100)}%
							</td>
							<td class="border-line border-b px-1.5 py-2 text-right">{row.index}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</details>
{/if}

<button class="btn btn-ghost self-start text-sm" data-tid="leave-squad" onclick={onLeave}>
	{t({ locale: $localeStore, key: 'join.leave' })}
</button>
