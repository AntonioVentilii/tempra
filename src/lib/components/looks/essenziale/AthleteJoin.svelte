<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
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
	class="flex flex-1 flex-col"
	data-tid="join-form"
	onsubmit={(e) => {
		e.preventDefault();
		onJoin({ code: codeInput, name: nameInput });
	}}
>
	<div class="flex flex-1 flex-col justify-center gap-8 py-8">
		<Headline as="h2" text={t({ locale: $localeStore, key: 'join.title' })} />
		<Field
			id="join-code"
			kind="code"
			label={t({ locale: $localeStore, key: 'join.code' })}
			inputmode="text"
			autocomplete="off"
			autocapitalize="characters"
			maxlength={SQUAD_CODE_LENGTH}
			bind:value={codeInput}
			required
		/>
		<div class="flex flex-col gap-2">
			<Field
				id="join-name"
				kind="text"
				label={t({ locale: $localeStore, key: 'join.name' })}
				maxlength={ATHLETE_NAME_MAX}
				autocomplete="given-name"
				placeholder={t({ locale: $localeStore, key: 'join.name.placeholder' })}
				aria-describedby="join-name-hint"
				bind:value={nameInput}
				required
			/>
			<p id="join-name-hint" class="text-fg-2 text-sm">
				{t({ locale: $localeStore, key: 'join.name.hint' })}
				<a class="underline" href="/privacy">
					{t({ locale: $localeStore, key: 'footer.privacy' })}
				</a>
			</p>
		</div>
		{#if nonNullish(error)}
			<p class="text-bad text-lg" role="alert" data-tid="join-error">{error}</p>
		{/if}
	</div>
	<ActionBar
		type="submit"
		label={t({ locale: $localeStore, key: 'join.cta' })}
		disabled={joining}
		data-tid="join-submit"
	/>
</form>
