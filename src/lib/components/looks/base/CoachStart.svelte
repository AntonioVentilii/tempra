<script lang="ts">
	import { SQUAD_NAME_MAX, SQUAD_CODE_LENGTH } from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { CoachStartProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { busy, onCreate, onRestore }: CoachStartProps = $props();

	let nameInput = $state('');
	let restoreCode = $state('');
	let restoreKey = $state('');
</script>

<form
	class="card flex flex-col gap-3"
	data-tid="create-squad"
	onsubmit={(e) => {
		e.preventDefault();
		onCreate(nameInput);
	}}
>
	<h2 class="text-2xl font-bold">{t({ locale: $localeStore, key: 'coach.create.title' })}</h2>
	<div>
		<label class="label" for="squad-name">
			{t({ locale: $localeStore, key: 'coach.create.name' })}
		</label>
		<input
			id="squad-name"
			class="input"
			type="text"
			maxlength={SQUAD_NAME_MAX}
			placeholder={t({ locale: $localeStore, key: 'coach.create.name.placeholder' })}
			bind:value={nameInput}
			required
		/>
	</div>
	<button class="btn btn-primary btn-big" type="submit" disabled={busy} data-tid="create-submit">
		{t({ locale: $localeStore, key: 'coach.create.cta' })}
	</button>
</form>

<form
	class="card flex flex-col gap-3"
	data-tid="restore-squad"
	onsubmit={(e) => {
		e.preventDefault();
		onRestore({ code: restoreCode, key: restoreKey });
	}}
>
	<h3 class="text-fg-2 text-base font-bold tracking-[.08em]">
		{t({ locale: $localeStore, key: 'coach.restore.title' })}
	</h3>
	<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.restore.text' })}</p>
	<div class="flex flex-wrap gap-2.5">
		<div class="min-w-0 flex-1 basis-32">
			<label class="label" for="restore-code">
				{t({ locale: $localeStore, key: 'join.code' })}
			</label>
			<input
				id="restore-code"
				class="input uppercase"
				type="text"
				maxlength={SQUAD_CODE_LENGTH}
				autocapitalize="characters"
				bind:value={restoreCode}
			/>
		</div>
		<div class="min-w-0 flex-[2] basis-48">
			<label class="label" for="restore-key">
				{t({ locale: $localeStore, key: 'coach.restore.key' })}
			</label>
			<input id="restore-key" class="input" type="password" bind:value={restoreKey} />
		</div>
	</div>
	<button class="btn" type="submit" disabled={busy}>
		{t({ locale: $localeStore, key: 'coach.restore.cta' })}
	</button>
</form>
