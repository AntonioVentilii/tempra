<script lang="ts">
	import Field from '#lib/components/looks/essenziale/Field.svelte';
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { SQUAD_CODE_LENGTH, SQUAD_NAME_MAX } from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { CoachStartProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { busy, onCreate, onRestore }: CoachStartProps = $props();

	let name = $state('');
	// The two halves of a coach link, typed by hand.
	let restore = $state({ code: '', key: '' });
</script>

<form
	class="flex flex-col gap-10 pt-6"
	data-tid="create-squad"
	onsubmit={(e) => {
		e.preventDefault();
		onCreate(name);
	}}
>
	<h1 class="text-7xl font-extrabold normal-case not-italic">
		{t({ locale: $localeStore, key: 'coach.create.title' })}
	</h1>
	<Field
		id="squad-name"
		label={t({ locale: $localeStore, key: 'coach.create.name' })}
		maxlength={SQUAD_NAME_MAX}
		placeholder={t({ locale: $localeStore, key: 'coach.create.name.placeholder' })}
		required
		bind:value={name}
	/>
	<ActionBar
		label={t({ locale: $localeStore, key: 'coach.create.cta' })}
		type="submit"
		disabled={busy}
		data-tid="create-submit"
	/>
</form>

<form
	class="flex flex-col gap-4 pt-12"
	data-tid="restore-squad"
	onsubmit={(e) => {
		e.preventDefault();
		onRestore($state.snapshot(restore));
	}}
>
	<h2 class="font-body text-lg font-semibold tracking-normal normal-case not-italic">
		{t({ locale: $localeStore, key: 'coach.restore.title' })}
	</h2>
	<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.restore.text' })}</p>
	<div class="flex flex-wrap gap-x-6 gap-y-4">
		<div class="min-w-0 flex-1 basis-32">
			<Field
				id="restore-code"
				label={t({ locale: $localeStore, key: 'join.code' })}
				class="uppercase"
				maxlength={SQUAD_CODE_LENGTH}
				autocapitalize="characters"
				bind:value={restore.code}
			/>
		</div>
		<div class="min-w-0 flex-[2] basis-48">
			<Field
				id="restore-key"
				label={t({ locale: $localeStore, key: 'coach.restore.key' })}
				type="password"
				bind:value={restore.key}
			/>
		</div>
	</div>
	<TextButton class="self-start" type="submit" disabled={busy}>
		{t({ locale: $localeStore, key: 'coach.restore.cta' })}
	</TextButton>
</form>
