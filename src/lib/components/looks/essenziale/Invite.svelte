<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { InviteProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { step, invite, busy, error, onAccount, onJoin }: InviteProps = $props();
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
			{#if step === 'sign-in'}
				<p class="text-fg-2">{t({ locale: $localeStore, key: 'invite.signin.text' })}</p>
			{:else if step === 'profile'}
				<p class="text-fg-2">{t({ locale: $localeStore, key: 'invite.profile.text' })}</p>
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
	{#if step === 'sign-in' || step === 'profile'}
		<ActionBar
			label={t({
				locale: $localeStore,
				key: step === 'sign-in' ? 'invite.signin' : 'invite.profile'
			})}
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
