<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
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
	<Headline as="h1" text={t({ locale: $localeStore, key: 'coach.create.title' })} />
	<Field
		id="squad-name"
		kind="text"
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
	class="flex flex-col gap-6 pt-16"
	data-tid="restore-squad"
	onsubmit={(e) => {
		e.preventDefault();
		onRestore($state.snapshot(restore));
	}}
>
	<div class="flex flex-col gap-2">
		<h2 class="text-3xl">{t({ locale: $localeStore, key: 'coach.restore.title' })}</h2>
		<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.restore.text' })}</p>
	</div>
	<Field
		id="restore-code"
		kind="code"
		label={t({ locale: $localeStore, key: 'join.code' })}
		maxlength={SQUAD_CODE_LENGTH}
		autocapitalize="characters"
		bind:value={restore.code}
	/>
	<Field
		id="restore-key"
		kind="text"
		label={t({ locale: $localeStore, key: 'coach.restore.key' })}
		type="password"
		bind:value={restore.key}
	/>
	<TextButton class="self-start" type="submit" disabled={busy}>
		{t({ locale: $localeStore, key: 'coach.restore.cta' })}
	</TextButton>
</form>
