<script lang="ts">
	import DurationSelect from '#lib/components/looks/essenziale/DurationSelect.svelte';
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import BigNumber from '#lib/components/looks/essenziale/ui/BigNumber.svelte';
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import InfoTip from '#lib/components/ui/InfoTip.svelte';
	import LookSelect from '#lib/components/ui/LookSelect.svelte';
	import {
		BLOCK_DURATIONS_S,
		COACH_MESSAGE_MAX,
		GAME_DURATIONS_S
	} from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { GAME_KEYS, type ConfigSwitch, type SquadConfig } from '#lib/types/config.js';
	import type { ConfigFormProps } from '#lib/types/look.js';
	import { toggleGame } from '#lib/utils/config.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { formatDuration } from '#lib/utils/time.utils.js';
	import { untrack } from 'svelte';

	let { config, busy, onPublish }: ConfigFormProps = $props();

	// Local draft: edits stay here until the coach publishes. The route remounts this view
	// whenever the published config changes, so a publish from any device resets it.
	let draft = $state<SquadConfig>(untrack(() => ({ ...config, games: [...config.games] })));

	// The on/off parameters; the form lists them in this key order. A new switch in the
	// config does not compile until it has its row here.
	const SWITCHES: Record<ConfigSwitch, { label: I18nKey; hint: I18nKey }> = {
		time_pressure: { label: 'coach.pressure', hint: 'coach.pressure.hint' },
		distractors: { label: 'coach.distractors', hint: 'coach.distractors.hint' },
		penalty_on_error: { label: 'coach.penalty', hint: 'coach.penalty.hint' },
		auto_adapt: { label: 'coach.adapt', hint: 'coach.adapt.hint' }
	};
	const SWITCH_FIELDS = Object.keys(SWITCHES) as ConfigSwitch[];
</script>

<div class="flex flex-col gap-10 pt-12">
	<div class="grid gap-10 sm:grid-cols-2">
		<div class="flex flex-col gap-2">
			<label class="label" for="c-diff">
				{t({ locale: $localeStore, key: 'coach.difficulty' })}
			</label>
			<BigNumber value={draft.difficulty} size="mid" />
			<input
				id="c-diff"
				type="range"
				min="1"
				max="5"
				class="accent-accent w-full"
				bind:value={draft.difficulty}
			/>
			<p class="text-fg-2 text-sm">
				{t({ locale: $localeStore, key: `difficulty.${draft.difficulty}` as I18nKey })}
			</p>
		</div>

		<div class="flex flex-col gap-2">
			<label class="label" for="c-block">
				{t({ locale: $localeStore, key: 'coach.block' })}
			</label>
			<!-- The length reads big; the real select lies on top of it, so a tap opens the native picker. -->
			<div class="focus-within:outline-cool relative self-start focus-within:outline-2">
				<BigNumber value={formatDuration(draft.block_duration_s)} size="mid" />
				<DurationSelect
					id="c-block"
					class="absolute inset-0 cursor-pointer opacity-0"
					durations={BLOCK_DURATIONS_S}
					bind:value={draft.block_duration_s}
				/>
			</div>
			<span class="flex items-center gap-3 text-sm">
				<label class="label" for="c-game">
					{t({ locale: $localeStore, key: 'coach.game' })}
				</label>
				<DurationSelect
					id="c-game"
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
	</fieldset>

	<div>
		{#each SWITCH_FIELDS as field (field)}
			{@const { label, hint } = SWITCHES[field]}
			{@const id = `c-${field}`}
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
			<label class="label" for="c-look">{t({ locale: $localeStore, key: 'coach.look' })}</label>
			<InfoTip
				label={t({ locale: $localeStore, key: 'coach.look' })}
				text={t({ locale: $localeStore, key: 'coach.look.hint' })}
			/>
		</span>
		<LookSelect
			id="c-look"
			class="border-line self-start border-b bg-transparent py-1 text-lg"
			bind:value={draft.look}
		/>
	</div>

	<Field
		id="c-msg"
		kind="text"
		label={t({ locale: $localeStore, key: 'coach.message' })}
		maxlength={COACH_MESSAGE_MAX}
		placeholder={t({ locale: $localeStore, key: 'coach.message.placeholder' })}
		bind:value={draft.message}
	/>

	<ActionBar
		label={t({ locale: $localeStore, key: 'coach.publish' })}
		disabled={busy}
		onclick={() => onPublish(draft)}
	/>
</div>
