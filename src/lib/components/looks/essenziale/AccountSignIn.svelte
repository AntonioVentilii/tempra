<script lang="ts">
	import AccountFrame from '#lib/components/looks/essenziale/AccountFrame.svelte';
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Field from '#lib/components/looks/essenziale/ui/Field.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { SIGN_IN_PROVIDERS } from '#lib/types/account.js';
	import type { SignInProps } from '#lib/types/look.js';
	import { providerState } from '#lib/utils/account.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';

	let { busy, error, providers, onSendCode, onProvider }: SignInProps = $props();

	let email = $state('');
</script>

<AccountFrame {error}>
	<p class="text-fg-2 max-w-prose">{t({ locale: $localeStore, key: 'account.lead' })}</p>
	<div class="flex flex-col gap-3">
		{#each SIGN_IN_PROVIDERS as provider (provider)}
			{@const state = providerState({ providers, provider })}
			<button
				type="button"
				class="border-fg font-display flex w-full cursor-pointer items-baseline justify-between gap-3 border-2 px-6 py-4 text-left text-2xl font-extrabold disabled:cursor-default disabled:opacity-50"
				disabled={busy || state !== 'on'}
				data-tid="sign-in-{provider}"
				onclick={() => onProvider(provider)}
			>
				{t({ locale: $localeStore, key: `account.${provider}` as I18nKey })}
				{#if state === 'soon'}
					<span class="font-body text-sm font-normal">
						{t({ locale: $localeStore, key: 'account.provider.soon' })}
					</span>
				{/if}
			</button>
		{/each}
	</div>
	<form
		class="flex flex-col gap-8"
		onsubmit={(event) => {
			event.preventDefault();
			onSendCode(email);
		}}
	>
		<Field
			id="account-email"
			kind="text"
			type="email"
			autocomplete="email"
			inputmode="email"
			required
			label={t({ locale: $localeStore, key: 'account.email' })}
			bind:value={email}
		/>
		<ActionBar
			type="submit"
			label={t({ locale: $localeStore, key: 'account.email.send' })}
			disabled={busy}
		/>
	</form>
</AccountFrame>
