<script lang="ts">
	import AccountConnections from '#lib/components/looks/essenziale/AccountConnections.svelte';
	import AccountFrame from '#lib/components/looks/essenziale/AccountFrame.svelte';
	import DeleteSection from '#lib/components/looks/essenziale/ui/DeleteSection.svelte';
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { DISPLAY_NAME_MAX } from '#lib/constants/account.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ProfileProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { untrack } from 'svelte';

	let {
		email,
		profile,
		busy,
		error,
		providers,
		connections,
		onSave,
		onLink,
		onUnlink,
		onSignOut,
		onDelete
	}: ProfileProps = $props();

	// Drawn once the profile is loaded: the fields start from it and are the person's from then on.
	let handle = $state(untrack(() => profile?.handle ?? ''));
	let displayName = $state(untrack(() => profile?.displayName ?? ''));
</script>

<AccountFrame {error}>
	<p class="text-fg-2" data-tid="account-email">{email}</p>
	<form
		class="flex flex-col gap-8"
		onsubmit={(event) => {
			event.preventDefault();
			onSave({ handle, displayName });
		}}
	>
		<Field
			id="account-handle"
			kind="text"
			autocomplete="username"
			autocapitalize="none"
			required
			label={t({ locale: $localeStore, key: 'account.handle' })}
			bind:value={handle}
		/>
		<p class="text-fg-2 -mt-6 text-sm">{t({ locale: $localeStore, key: 'account.handle.hint' })}</p>
		<Field
			id="account-name"
			kind="text"
			autocomplete="name"
			maxlength={DISPLAY_NAME_MAX}
			label={t({ locale: $localeStore, key: 'account.name' })}
			bind:value={displayName}
		/>
		<ActionBar
			type="submit"
			label={t({ locale: $localeStore, key: 'account.save' })}
			disabled={busy}
		/>
	</form>
	<AccountConnections {email} {providers} {connections} {busy} {onLink} {onUnlink} />
	<TextButton
		label={t({ locale: $localeStore, key: 'account.signout' })}
		disabled={busy}
		onclick={onSignOut}
	/>
	<DeleteSection
		title={t({ locale: $localeStore, key: 'account.delete.title' })}
		text={t({ locale: $localeStore, key: 'account.delete.text' })}
		label={t({ locale: $localeStore, key: 'account.delete' })}
		tid="account-delete"
		{busy}
		{onDelete}
	/>
</AccountFrame>
