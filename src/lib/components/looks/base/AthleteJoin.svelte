<script lang="ts">
	import { ATHLETE_NAME_MAX, SQUAD_CODE_LENGTH } from '#lib/constants/config.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteJoinProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { untrack } from 'svelte';

	let { code, name, joining, error, onJoin }: AthleteJoinProps = $props();

	let codeInput = $state(untrack(() => code));
	let nameInput = $state(untrack(() => name));
</script>

<form
	class="card flex flex-col gap-3"
	data-tid="join-form"
	onsubmit={(e) => {
		e.preventDefault();
		onJoin({ code: codeInput, name: nameInput });
	}}
>
	<h2 class="text-2xl font-bold">{t({ locale: $localeStore, key: 'join.title' })}</h2>
	<div>
		<label class="label" for="join-code">{t({ locale: $localeStore, key: 'join.code' })}</label>
		<input
			id="join-code"
			class="input code uppercase"
			type="text"
			inputmode="text"
			autocomplete="off"
			autocapitalize="characters"
			maxlength={SQUAD_CODE_LENGTH}
			bind:value={codeInput}
			required
		/>
	</div>
	<div>
		<label class="label" for="join-name">{t({ locale: $localeStore, key: 'join.name' })}</label>
		<input
			id="join-name"
			class="input"
			type="text"
			maxlength={ATHLETE_NAME_MAX}
			autocomplete="given-name"
			placeholder={t({ locale: $localeStore, key: 'join.name.placeholder' })}
			aria-describedby="join-name-hint"
			bind:value={nameInput}
			required
		/>
		<p id="join-name-hint" class="text-fg-2 mt-1 text-xs">
			{t({ locale: $localeStore, key: 'join.name.hint' })}
			<a href="/privacy">{t({ locale: $localeStore, key: 'footer.privacy' })}</a>
		</p>
	</div>
	{#if nonNullish(error)}
		<p class="text-bad text-sm" role="alert" data-tid="join-error">{error}</p>
	{/if}
	<button class="btn btn-primary btn-big" type="submit" disabled={joining} data-tid="join-submit">
		{t({ locale: $localeStore, key: 'join.cta' })}
	</button>
</form>
