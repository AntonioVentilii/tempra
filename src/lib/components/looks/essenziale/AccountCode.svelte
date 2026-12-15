<script lang="ts">
	import AccountFrame from '#lib/components/looks/essenziale/AccountFrame.svelte';
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { EMAIL_CODE_LENGTH } from '#lib/constants/account.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { EmailCodeProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { email, busy, error, onVerifyCode, onRestart }: EmailCodeProps = $props();

	let code = $state('');
</script>

<AccountFrame {error}>
	<p class="text-fg-2 max-w-prose" data-tid="account-code-sent">
		{t({ locale: $localeStore, key: 'account.code.sent', values: { email } })}
	</p>
	<form
		class="flex flex-col gap-8"
		onsubmit={(event) => {
			event.preventDefault();
			onVerifyCode(code);
		}}
	>
		<Field
			id="account-code"
			kind="code"
			inputmode="numeric"
			autocomplete="one-time-code"
			maxlength={EMAIL_CODE_LENGTH}
			required
			label={t({ locale: $localeStore, key: 'account.code' })}
			bind:value={code}
		/>
		<ActionBar
			type="submit"
			label={t({ locale: $localeStore, key: 'account.code.verify' })}
			disabled={busy}
		/>
	</form>
	<TextButton label={t({ locale: $localeStore, key: 'account.code.other' })} onclick={onRestart} />
</AccountFrame>
