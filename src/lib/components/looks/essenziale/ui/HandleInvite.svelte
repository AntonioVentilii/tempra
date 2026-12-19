<script lang="ts">
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';

	interface Props {
		/** The field's id, unique on the page. */
		id: string;
		busy: boolean;
		onInvite: (handle: string) => void;
	}

	let { id, busy, onInvite }: Props = $props();

	let handle = $state('');
</script>

<!-- One person invited by their handle; the field empties once the invite goes. -->
<form
	class="flex flex-col gap-3"
	data-tid="handle-invite"
	onsubmit={(event) => {
		event.preventDefault();
		onInvite(handle);
		handle = '';
	}}
>
	<Field
		{id}
		kind="text"
		autocomplete="off"
		autocapitalize="none"
		required
		label={t({ locale: $localeStore, key: 'coach.handle.label' })}
		bind:value={handle}
	/>
	<TextButton
		type="submit"
		label={t({ locale: $localeStore, key: 'coach.handle.send' })}
		data-tid="handle-invite-send"
		disabled={busy}
	/>
</form>
