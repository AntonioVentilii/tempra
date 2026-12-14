<script lang="ts">
	import ActionButton from '#lib/components/looks/gioco/ui/ActionButton.svelte';
	import Bubble from '#lib/components/looks/gioco/ui/Bubble.svelte';
	import Field from '#lib/components/looks/gioco/ui/Field.svelte';
	import Tempo from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteJoinProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { untrack } from 'svelte';

	let { code, name, joining, error, onJoin }: AthleteJoinProps = $props();

	let codeInput = $state(untrack(() => code));
	let nameInput = $state(untrack(() => name));
</script>

<!-- Tempo waits on his toes and asks to join; code and name, then the volt way in. -->
<form
	class="flex flex-1 flex-col gap-6 pt-4 pb-6"
	data-tid="join-form"
	onsubmit={(e) => {
		e.preventDefault();
		onJoin({ code: codeInput, name: nameInput });
	}}
>
	<div class="flex flex-col items-center gap-2">
		<Bubble tail="down">
			<h2 class="text-2xl">{t({ locale: $localeStore, key: 'join.title' })}</h2>
		</Bubble>
		<Tempo mood={nonNullish(error) ? 'oops' : 'idle'} size={120} />
	</div>
	<Field
		id="join-code"
		kind="code"
		label={t({ locale: $localeStore, key: 'join.code' })}
		bind:value={codeInput}
		required
	/>
	<div class="flex flex-col gap-2">
		<Field
			id="join-name"
			kind="name"
			label={t({ locale: $localeStore, key: 'join.name' })}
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
		<p class="text-bad text-lg font-semibold" role="alert" data-tid="join-error">{error}</p>
	{/if}
	<div class="mt-auto">
		<ActionButton
			type="submit"
			label={t({ locale: $localeStore, key: 'join.cta' })}
			disabled={joining}
			data-tid="join-submit"
		/>
	</div>
</form>
