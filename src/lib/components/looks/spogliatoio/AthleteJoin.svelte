<script lang="ts">
	import Composer from '#lib/components/looks/spogliatoio/ui/Composer.svelte';
	import Field from '#lib/components/looks/spogliatoio/ui/Field.svelte';
	import Message from '#lib/components/looks/spogliatoio/ui/Message.svelte';
	import Room from '#lib/components/looks/spogliatoio/ui/Room.svelte';
	import Send from '#lib/components/looks/spogliatoio/ui/Send.svelte';
	import Thread from '#lib/components/looks/spogliatoio/ui/Thread.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { AthleteJoinProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { untrack } from 'svelte';

	let { code, name, joining, error, onJoin }: AthleteJoinProps = $props();

	let codeInput = $state(untrack(() => code));
	let nameInput = $state(untrack(() => name));
</script>

<!-- The door of the room: Tempra asks for the code and a name, the athlete answers in the composer. -->
<Room
	as="form"
	data-tid="join-form"
	onsubmit={(e) => {
		e.preventDefault();
		onJoin({ code: codeInput, name: nameInput });
	}}
>
	<Thread>
		<Message from="app">
			<h2 class="text-3xl leading-none">{t({ locale: $localeStore, key: 'join.title' })}</h2>
			<p id="join-name-hint" class="text-fg-2 mt-1.5">
				{t({ locale: $localeStore, key: 'join.name.hint' })}
				<a class="text-fg underline underline-offset-4" href="/privacy">
					{t({ locale: $localeStore, key: 'footer.privacy' })}
				</a>
			</p>
		</Message>
		{#if nonNullish(error)}
			<Message from="app">
				<p class="text-bad text-lg font-semibold" role="alert" data-tid="join-error">{error}</p>
			</Message>
		{/if}
	</Thread>
	<Composer>
		<Field
			id="join-code"
			kind="code"
			label={t({ locale: $localeStore, key: 'join.code' })}
			bind:value={codeInput}
			required
		/>
		<Field
			id="join-name"
			kind="name"
			label={t({ locale: $localeStore, key: 'join.name' })}
			placeholder={t({ locale: $localeStore, key: 'join.name.placeholder' })}
			aria-describedby="join-name-hint"
			bind:value={nameInput}
			required
		/>
		<Send
			type="submit"
			label={t({ locale: $localeStore, key: 'join.cta' })}
			disabled={joining}
			data-tid="join-submit"
		/>
	</Composer>
</Room>
