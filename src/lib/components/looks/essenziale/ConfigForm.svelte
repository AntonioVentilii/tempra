<script lang="ts">
	import DurationSelect from '#lib/components/ui/DurationSelect.svelte';
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import BigNumber from '#lib/components/looks/essenziale/ui/BigNumber.svelte';
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import LookSelect from '#lib/components/ui/LookSelect.svelte';
	import OptionSelect from '#lib/components/ui/OptionSelect.svelte';
	import ChoiceSelect from '#lib/components/ui/ChoiceSelect.svelte';
	import {
		BLOCK_DURATIONS_S,
		COACH_MESSAGE_MAX,
		DIFFICULTY_MAX,
		DIFFICULTY_MIN,
		GAME_DURATIONS_S,
		ROUNDS
	} from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { GAME_KEYS, type SquadConfig } from '#lib/types/config.js';
	import type { ConfigFormProps } from '#lib/types/look.js';
	import {
		BLOCK_MODE_LABELS,
		CONFIG_SWITCHES,
		CONFIG_SWITCH_FIELDS,
		GAME_ORDER_LABELS,
		toggleGame
	} from '#lib/utils/config.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { formatDuration } from '#lib/utils/time.utils.js';
	import { untrack } from 'svelte';

	let { config, busy, onPublish, action, idPrefix = 'c' }: ConfigFormProps = $props();

	// Local draft: edits stay here until the coach publishes. The route remounts this view
	// whenever the published config changes, so a publish from any device resets it.
	let draft = $state<SquadConfig>(untrack(() => ({ ...config })));

	const byRounds = $derived(draft.block_mode === 'rounds');

	// A select laid over its big number: invisible, but it takes the tap.
	const OVERLAY = 'absolute inset-0 cursor-pointer opacity-0';
</script>

<div class="flex flex-col gap-10 pt-12">
	<div class="grid gap-10 sm:grid-cols-2">
		<div class="flex flex-col gap-2">
			<label class="label" for="{idPrefix}-diff">
				{t({ locale: $localeStore, key: 'coach.difficulty' })}
			</label>
			<BigNumber value={draft.difficulty} size="mid" />
			<input
				id="{idPrefix}-diff"
				type="range"
				min={DIFFICULTY_MIN}
				max={DIFFICULTY_MAX}
				class="accent-accent w-full"
				bind:value={draft.difficulty}
			/>
			<p class="text-fg-2 text-sm">
				{t({ locale: $localeStore, key: `difficulty.${draft.difficulty}` as I18nKey })}
			</p>
		</div>

		<div class="flex flex-col gap-2">
			<!-- The length or the rounds read big; the real select lies on top, so a tap opens the native picker. -->
			<label class="label" for={byRounds ? `${idPrefix}-rounds` : `${idPrefix}-block`}>
				{t({ locale: $localeStore, key: byRounds ? 'coach.rounds' : 'coach.block' })}
			</label>
			<div class="focus-within:outline-cool relative self-start focus-within:outline-2">
				<BigNumber
					value={byRounds ? draft.rounds : formatDuration(draft.block_duration_s)}
					size="mid"
				/>
				{#if byRounds}
					<OptionSelect
						id="{idPrefix}-rounds"
						class={OVERLAY}
						options={ROUNDS}
						text={String}
						bind:value={draft.rounds}
					/>
				{:else}
					<DurationSelect
						id="{idPrefix}-block"
						class={OVERLAY}
						durations={BLOCK_DURATIONS_S}
						bind:value={draft.block_duration_s}
					/>
				{/if}
			</div>
			<span class="flex items-center gap-3 text-sm">
				<label class="label" for="{idPrefix}-mode">
					{t({ locale: $localeStore, key: 'coach.mode' })}
				</label>
				<InfoTip
					label={t({ locale: $localeStore, key: 'coach.mode' })}
					text={t({ locale: $localeStore, key: 'coach.mode.hint' })}
				/>
				<ChoiceSelect
					id="{idPrefix}-mode"
					class="border-line border-b bg-transparent py-1"
					choices={BLOCK_MODE_LABELS}
					bind:value={draft.block_mode}
				/>
			</span>
			<span class="flex items-center gap-3 text-sm">
				<label class="label" for="{idPrefix}-game">
					{t({ locale: $localeStore, key: 'coach.game' })}
				</label>
				<DurationSelect
					id="{idPrefix}-game"
					class="border-line border-b bg-transparent py-1"
					durations={GAME_DURATIONS_S}
					bind:value={draft.game_duration_s}
				/>
			</span>
		</div>
	</div>

	<fieldset class="flex flex-col gap-3">
		<legend class="label mb-3">
			{t({ locale: $localeStore, key: 'coach.games' })}
		</legend>
		<div class="flex flex-wrap gap-x-6 gap-y-3">
			{#each GAME_KEYS as key (key)}
				<label class="inline-flex cursor-pointer items-center gap-2 text-lg select-none">
					<input
						type="checkbox"
						class="accent-accent size-4"
						checked={draft.games.includes(key)}
						onchange={() => (draft.games = toggleGame({ games: draft.games, key }))}
					/>
					{t({ locale: $localeStore, key: `game.${key}.name` as I18nKey })}
				</label>
			{/each}
		</div>
		<span class="mt-2 flex items-center gap-3 text-sm">
			<label class="label" for="{idPrefix}-order">
				{t({ locale: $localeStore, key: 'coach.order' })}
			</label>
			<ChoiceSelect
				id="{idPrefix}-order"
				class="border-line border-b bg-transparent py-1"
				choices={GAME_ORDER_LABELS}
				bind:value={draft.game_order}
			/>
		</span>
	</fieldset>

	<div>
		{#each CONFIG_SWITCH_FIELDS as field (field)}
			{@const { label, hint } = CONFIG_SWITCHES[field]}
			{@const id = `${idPrefix}-${field}`}
			<div class="toggle-row">
				<span class="flex items-center gap-2">
					<label for={id}>{t({ locale: $localeStore, key: label })}</label>
					<InfoTip
						label={t({ locale: $localeStore, key: label })}
						text={t({ locale: $localeStore, key: hint })}
					/>
				</span>
				<input {id} type="checkbox" bind:checked={draft[field]} />
			</div>
		{/each}
	</div>

	<div class="flex flex-col gap-2">
		<span class="flex items-center gap-2">
			<label class="label" for="{idPrefix}-look">
				{t({ locale: $localeStore, key: 'coach.look' })}
			</label>
			<InfoTip
				label={t({ locale: $localeStore, key: 'coach.look' })}
				text={t({ locale: $localeStore, key: 'coach.look.hint' })}
			/>
		</span>
		<LookSelect
			id="{idPrefix}-look"
			class="border-line self-start border-b bg-transparent py-1 text-lg"
			bind:value={draft.look}
		/>
	</div>

	<Field
		id="{idPrefix}-msg"
		kind="text"
		label={t({ locale: $localeStore, key: 'coach.message' })}
		maxlength={COACH_MESSAGE_MAX}
		placeholder={t({ locale: $localeStore, key: 'coach.message.placeholder' })}
		bind:value={draft.message}
	/>

	<ActionBar
		label={action ?? t({ locale: $localeStore, key: 'coach.publish' })}
		disabled={busy}
		onclick={() => onPublish(draft)}
	/>
</div>
