<script lang="ts">
	import TextAction from '#lib/components/looks/spogliatoio/ui/TextAction.svelte';
	import ToggleChip from '#lib/components/looks/spogliatoio/ui/ToggleChip.svelte';
	import Arrow from '#lib/components/looks/spogliatoio/ui/Arrow.svelte';
	import { PRESETS, presetIndexOf } from '#lib/components/looks/spogliatoio/ui/presets.js';
	import DurationSelect from '#lib/components/ui/DurationSelect.svelte';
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
	import { blockLengthS } from '#lib/utils/block.utils.js';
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
	import { slide } from 'svelte/transition';
	import { motionMs } from '#lib/utils/motion.utils.js';

	let { config, busy, onPublish, action, idPrefix = 'c' }: ConfigFormProps = $props();

	// Local draft: edits stay here until the coach publishes. The route remounts this view
	// whenever the published config changes, so a publish from any device resets it.
	let draft = $state<SquadConfig>(untrack(() => ({ ...config })));
	let more = $state(false);

	const presetIndex = $derived(presetIndexOf(draft));
	const levelText = $derived(
		t({ locale: $localeStore, key: `difficulty.${draft.difficulty}` as I18nKey })
	);

	// Row classes of the parameters under "Altro": a label on the left, its control on the right.
	const ROW = 'flex items-center justify-between gap-3 py-2.5';
	const SELECT = 'bg-bg text-fg rounded-full px-3 py-1.5 font-semibold';
</script>

<!-- The coach's instruction as a message: the squad's pace in three presets, the switches as chips,
     the rest under "Altro", and the message with its round send button as the composer. Publishing
     is the same action as in every look. -->
<div class="flex flex-col gap-3 pt-6">
	<div class="bg-bg-2 flex flex-col gap-3 rounded-[22px] p-3.5">
		<div class="flex items-center justify-between">
			<p class="text-fg-2 text-xs font-semibold tracking-[.12em] uppercase">
				{t({ locale: $localeStore, key: 'coach.presets' })}
			</p>
			<TextAction
				label={t({ locale: $localeStore, key: 'coach.more' })}
				aria-expanded={more}
				onclick={() => (more = !more)}
			/>
		</div>

		<!-- Native radios: arrow keys move between the presets and the group is one tab stop. -->
		<fieldset class="bg-bg relative grid grid-cols-3 rounded-full p-1">
			<legend class="sr-only">{t({ locale: $localeStore, key: 'coach.presets' })}</legend>
			{#if presetIndex >= 0}
				<i
					class="thumb bg-accent absolute inset-y-1 left-1 w-[calc((100%-.5rem)/3)] rounded-full"
					style:transform="translateX({presetIndex * 100}%)"
				></i>
			{/if}
			{#each PRESETS as { label, values }, i (label)}
				<label
					class={[
						'heading has-focus-visible:outline-accent relative grid min-h-[50px] cursor-pointer place-items-center rounded-full text-xl transition-colors has-focus-visible:outline-2',
						i === presetIndex ? 'text-on-accent' : 'text-fg-2'
					]}
				>
					<input
						type="radio"
						name="preset"
						class="sr-only"
						checked={i === presetIndex}
						onchange={() => (draft = { ...draft, ...values })}
					/>
					{t({ locale: $localeStore, key: label })}
				</label>
			{/each}
		</fieldset>
		<p class="text-fg-2 tnum px-0.5 text-sm">
			{levelText}
			{formatDuration(blockLengthS(draft))} ·
			{t({ locale: $localeStore, key: 'athlete.games' })}
			{draft.games.length}
		</p>

		<div class="flex flex-wrap gap-1.5">
			{#each CONFIG_SWITCH_FIELDS as field (field)}
				{@const { label, hint } = CONFIG_SWITCHES[field]}
				<ToggleChip bind:checked={draft[field]}>
					{t({ locale: $localeStore, key: label })}
					{#snippet after()}
						<InfoTip
							label={t({ locale: $localeStore, key: label })}
							text={t({ locale: $localeStore, key: hint })}
						/>
					{/snippet}
				</ToggleChip>
			{/each}
		</div>

		{#if more}
			<div
				class="divide-line flex flex-col divide-y"
				transition:slide={{ duration: motionMs(240) }}
			>
				<p class={ROW}>
					<label for="{idPrefix}-diff">
						{t({ locale: $localeStore, key: 'coach.difficulty' })}
					</label>
					<span class="flex items-center gap-2">
						<span class="text-fg-2 text-sm">
							{levelText}
						</span>
						<input
							id="{idPrefix}-diff"
							type="range"
							min={DIFFICULTY_MIN}
							max={DIFFICULTY_MAX}
							class="accent-accent w-28"
							bind:value={draft.difficulty}
						/>
					</span>
				</p>
				<p class={ROW}>
					<span class="flex items-center gap-2">
						<label for="{idPrefix}-mode">{t({ locale: $localeStore, key: 'coach.mode' })}</label>
						<InfoTip
							label={t({ locale: $localeStore, key: 'coach.mode' })}
							text={t({ locale: $localeStore, key: 'coach.mode.hint' })}
						/>
					</span>
					<ChoiceSelect
						id="{idPrefix}-mode"
						class={SELECT}
						choices={BLOCK_MODE_LABELS}
						bind:value={draft.block_mode}
					/>
				</p>
				{#if draft.block_mode === 'rounds'}
					<p class={ROW}>
						<label for="{idPrefix}-rounds">
							{t({ locale: $localeStore, key: 'coach.rounds' })}
						</label>
						<OptionSelect
							id="{idPrefix}-rounds"
							class={SELECT}
							options={ROUNDS}
							text={String}
							bind:value={draft.rounds}
						/>
					</p>
				{:else}
					<p class={ROW}>
						<label for="{idPrefix}-block">{t({ locale: $localeStore, key: 'coach.block' })}</label>
						<DurationSelect
							id="{idPrefix}-block"
							class={SELECT}
							durations={BLOCK_DURATIONS_S}
							bind:value={draft.block_duration_s}
						/>
					</p>
				{/if}
				<p class={ROW}>
					<label for="{idPrefix}-game">{t({ locale: $localeStore, key: 'coach.game' })}</label>
					<DurationSelect
						id="{idPrefix}-game"
						class={SELECT}
						durations={GAME_DURATIONS_S}
						bind:value={draft.game_duration_s}
					/>
				</p>
				<fieldset class="py-2.5">
					<legend class="mb-2">{t({ locale: $localeStore, key: 'coach.games' })}</legend>
					<div class="flex flex-wrap gap-1.5">
						{#each GAME_KEYS as key (key)}
							<ToggleChip
								checked={draft.games.includes(key)}
								onchange={() => (draft.games = toggleGame({ games: draft.games, key }))}
							>
								{t({ locale: $localeStore, key: `game.${key}.name` as I18nKey })}
							</ToggleChip>
						{/each}
					</div>
				</fieldset>
				<p class={ROW}>
					<label for="{idPrefix}-order">{t({ locale: $localeStore, key: 'coach.order' })}</label>
					<ChoiceSelect
						id="{idPrefix}-order"
						class={SELECT}
						choices={GAME_ORDER_LABELS}
						bind:value={draft.game_order}
					/>
				</p>
				<p class={ROW}>
					<span class="flex items-center gap-2">
						<label for="{idPrefix}-look">{t({ locale: $localeStore, key: 'coach.look' })}</label>
						<InfoTip
							label={t({ locale: $localeStore, key: 'coach.look' })}
							text={t({ locale: $localeStore, key: 'coach.look.hint' })}
						/>
					</span>
					<LookSelect id="{idPrefix}-look" class={SELECT} bind:value={draft.look} />
				</p>
			</div>
		{/if}
	</div>

	<div class="flex items-center gap-2.5">
		<label class="sr-only" for="{idPrefix}-msg">
			{t({ locale: $localeStore, key: 'coach.message' })}
		</label>
		<input
			id="{idPrefix}-msg"
			type="text"
			class="bg-bg-2 text-fg placeholder:text-fg-2 focus:border-accent h-[52px] min-w-0 flex-1 rounded-full border-2 border-transparent px-5 outline-none"
			maxlength={COACH_MESSAGE_MAX}
			placeholder={t({ locale: $localeStore, key: 'coach.message.placeholder' })}
			bind:value={draft.message}
		/>
		<button
			class="bg-accent text-on-accent grid size-[52px] shrink-0 cursor-pointer place-items-center rounded-full disabled:cursor-default disabled:opacity-50"
			aria-label={action ?? t({ locale: $localeStore, key: 'coach.publish' })}
			disabled={busy}
			onclick={() => onPublish(draft)}
		>
			<Arrow />
		</button>
	</div>
</div>

<style>
	.thumb {
		transition: transform 0.35s cubic-bezier(0.34, 1.4, 0.64, 1);
	}
</style>
