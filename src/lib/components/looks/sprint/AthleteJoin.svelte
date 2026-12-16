<script lang="ts">
	import Field from '#lib/components/looks/sprint/ui/Field.svelte';
	import GoButton from '#lib/components/looks/sprint/ui/GoButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteJoinProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { untrack } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';

	let { code, name, joining, error, onJoin }: AthleteJoinProps = $props();

	let codeInput = $state(untrack(() => code));
	let nameInput = $state(untrack(() => name));
</script>

<!-- Signing up for the race: the title runs in, the squad code and the name to print on the bib,
     then the volt start line. -->
<form
	class="flex flex-1 flex-col gap-6 pt-6 pb-6"
	data-tid="join-form"
	onsubmit={(e) => {
		e.preventDefault();
		onJoin({ code: codeInput, name: nameInput });
	}}
>
	<h2 class="text-accent text-6xl" in:fly={{ x: -80, duration: motionMs(420), easing: cubicOut }}>
		{t({ locale: $localeStore, key: 'join.title' })}
	</h2>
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
	<div class="-mx-2 mt-auto">
		<GoButton
			type="submit"
			label={t({ locale: $localeStore, key: 'join.cta' })}
			disabled={joining}
			data-tid="join-submit"
		/>
	</div>
</form>
