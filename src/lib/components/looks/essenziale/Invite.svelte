<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { InviteStep } from '#lib/types/config.js';
	import type { InviteProps } from '#lib/types/look.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { step, invite, busy, error, onAccount, onJoin }: InviteProps = $props();

	// The steps that send the person to the account page first: what they say, and the action.
	const ACCOUNT_STEPS: Partial<Record<InviteStep, { text: I18nKey; label: I18nKey }>> = {
		'sign-in': { text: 'invite.signin.text', label: 'invite.signin' },
		profile: { text: 'invite.profile.text', label: 'invite.profile' }
	};

	const toAccount = $derived(ACCOUNT_STEPS[step]);
</script>

<!-- The link's squad and what it asks of the person, with the one action at the bottom. -->
<section class="flex flex-1 flex-col" data-tid="invite">
	<div class="flex flex-1 flex-col justify-center gap-6 py-8">
		<Headline as="h1" text={t({ locale: $localeStore, key: 'invite.title' })} />
		{#if step === 'gone'}
			<p class="text-xl" data-tid="invite-gone">
				{t({ locale: $localeStore, key: 'invite.gone' })}
			</p>
		{:else if nonNullish(invite)}
			<p class="text-2xl">
				{t({ locale: $localeStore, key: `invite.${invite.role}`, values: { squad: invite.name } })}
			</p>
			{#if nonNullish(toAccount)}
				<p class="text-fg-2">{t({ locale: $localeStore, key: toAccount.text })}</p>
			{:else if step === 'requested'}
				<p class="text-fg-2" role="status" data-tid="invite-requested">
					{t({ locale: $localeStore, key: 'invite.requested' })}
				</p>
			{/if}
		{/if}
		{#if nonNullish(error)}
			<p class="text-bad" role="alert" data-tid="invite-error">{error}</p>
		{/if}
	</div>
	{#if nonNullish(toAccount)}
		<ActionBar
			label={t({ locale: $localeStore, key: toAccount.label })}
			data-tid="invite-account"
			onclick={onAccount}
		/>
	{:else if step === 'ready' && nonNullish(invite)}
		<ActionBar
			label={t({ locale: $localeStore, key: `invite.join.${invite.role}` })}
			data-tid="invite-join"
			disabled={busy}
			onclick={onJoin}
		/>
	{/if}
</section>
