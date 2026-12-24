<script lang="ts">
	import Chip from '#lib/components/looks/spogliatoio/ui/Chip.svelte';
	import Avatar from '#lib/components/looks/spogliatoio/ui/Avatar.svelte';
	import Composer from '#lib/components/looks/spogliatoio/ui/Composer.svelte';
	import Field from '#lib/components/looks/spogliatoio/ui/Field.svelte';
	import Live from '#lib/components/looks/spogliatoio/ui/Live.svelte';
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import Room from '#lib/components/looks/spogliatoio/ui/Room.svelte';
	import Posted from '#lib/components/looks/spogliatoio/ui/Posted.svelte';
	import Send from '#lib/components/looks/spogliatoio/ui/Send.svelte';
	import Thread from '#lib/components/looks/spogliatoio/ui/Thread.svelte';
	import { POSTED_BLOCKS } from '#lib/components/looks/spogliatoio/ui/thread.js';
	import Topbar from '#lib/components/looks/spogliatoio/ui/Topbar.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import { SPARKLINE_BLOCKS } from '#lib/constants/config.constants.js';
	import { LOCALE_TAG } from '#lib/constants/locale.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteHomeProps } from '#lib/types/look.js';
	import { blockInfo } from '#lib/utils/block-info.utils.js';
	import { blockLengthS } from '#lib/utils/block.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { indexTrendOf } from '#lib/utils/progress.utils.js';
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

	// The thread reads down to now: the oldest posted block first, the coach's instruction last.
	const posted = $derived(history.slice(0, POSTED_BLOCKS).reverse());
	const trend = $derived(indexTrendOf({ blocks: history, size: SPARKLINE_BLOCKS }));
</script>

<!-- The room: your latest blocks as your messages, the coach's instruction as theirs, and
     "Avvia recupero" as the send button. -->
<Room data-tid="athlete-home">
	<Topbar title={squad.name}>
		{#snippet sub()}
			{t({ locale: $localeStore, key: 'athlete.squad' })}
			<b class="text-fg tnum tracking-[.14em]" data-tid="squad-code">{squad.code}</b>
		{/snippet}
		{#snippet end()}
			<InfoTip {...blockInfo({ squad, locale: $localeStore })} />
			<Live
				on={realtimeLive}
				label={t({
					locale: $localeStore,
					key: realtimeLive ? 'athlete.realtime.on' : 'athlete.realtime.off'
				})}
			/>
		{/snippet}
	</Topbar>

	<Thread>
		{#if posted.length > 0}
			<div class="flex flex-col gap-3" data-tid="athlete-history">
				<h3 class="sr-only">{t({ locale: $localeStore, key: 'athlete.history' })}</h3>
				{#each posted as block, i (block.at)}
					<Posted
						{block}
						who={formatWhen({ iso: block.at, locale: LOCALE_TAG[$localeStore] })}
						trend={i === posted.length - 1 ? trend : []}
						faded={i < posted.length - 1}
					/>
				{/each}
			</div>
		{/if}
		{#if pending > 0}
			<p class="text-warn self-end text-sm font-semibold">
				{t({ locale: $localeStore, key: 'athlete.outbox', values: { n: pending } })}
			</p>
		{/if}
		<Message from="coach">
			{#if squad.config.message.length > 0}
				<p class="text-lg leading-snug" data-tid="coach-message">{squad.config.message}</p>
			{/if}
			<p class="mt-2 flex flex-wrap items-center gap-1.5" data-tid="athlete-kpis">
				<Chip>
					{t({ locale: $localeStore, key: 'athlete.difficulty' })}
					<b class="tnum" data-kpi-value>{squad.config.difficulty}</b>
				</Chip>
				<Chip class="tnum">
					{formatDuration(blockLengthS(squad.config))}
				</Chip>
				<Chip>
					{t({ locale: $localeStore, key: 'athlete.games' })}
					<b class="tnum">{squad.config.games.length}</b>
				</Chip>
			</p>
		</Message>
	</Thread>

	<Composer>
		<div class="flex items-end gap-2.5">
			<span class="pb-1.5"><Avatar name={nameInput} size="lg" /></span>
			<div class="flex-1">
				<Field
					id="athlete-name"
					kind="name"
					label={t({ locale: $localeStore, key: 'join.name' })}
					bind:value={nameInput}
					onchange={() => onRename(nameInput)}
				/>
			</div>
		</div>
		<Send
			label={t({ locale: $localeStore, key: 'athlete.start' })}
			data-tid="start-block"
			onclick={() => onStart(nameInput)}
			disabled={nameInput.trim().length === 0}
		/>
		<button
			class="text-fg-2 cursor-pointer self-center py-1 text-sm underline underline-offset-4"
			data-tid="leave-squad"
			onclick={onLeave}
		>
			{t({ locale: $localeStore, key: 'join.leave' })}
		</button>
	</Composer>
</Room>
