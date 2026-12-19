<script lang="ts">
	import ActionBar from '#lib/components/looks/essenziale/ui/ActionBar.svelte';
	import Headline from '#lib/components/looks/essenziale/ui/Headline.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { InviteStep } from '#lib/types/config.js';
	import type { InviteProps } from '#lib/types/look.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { memberName } from '#lib/utils/invite.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { step, invite, busy, error, onAccount, onJoin }: InviteProps = $props();

	// The steps that send the person to the account page first: what they say, and the action.
	const ACCOUNT_STEPS: Partial<Record<InviteStep, { text: I18nKey; label: I18nKey }>> = {
		'sign-in': { text: 'invite.signin.text', label: 'invite.signin' },
		profile: { text: 'invite.profile.text', label: 'invite.profile' }
	};

	// An athlete joins with an answer about earlier results: two answers of the same weight, none chosen for them.
	const ANSWERS: { share: boolean; label: I18nKey; detail: I18nKey; tid: string }[] = [
		{
			share: true,
			label: 'invite.join.share',
			detail: 'invite.join.share.detail',
			tid: 'invite-join-share'
		},
		{
			share: false,
			label: 'invite.join.fresh',
			detail: 'invite.join.fresh.detail',
			tid: 'invite-join-fresh'
		}
	];

	const toAccount = $derived(ACCOUNT_STEPS[step]);
	const athlete = $derived(invite?.role === 'athlete');
</script>

<!-- The link's squad and what it asks of the person, with the actions at the bottom. -->
<section class="flex flex-1 flex-col" data-tid="invite">
	<div class="flex flex-1 flex-col justify-center gap-6 py-8">
		<Headline as="h1" text={t({ locale: $localeStore, key: 'invite.title' })} />
		{#if step === 'gone'}
			<p class="text-xl" data-tid="invite-gone">
				{t({ locale: $localeStore, key: 'invite.gone' })}
			</p>
		{:else if nonNullish(invite)}
			<p class="text-2xl">
				{#if athlete && nonNullish(invite.coach)}
					{t({
						locale: $localeStore,
						key: 'invite.athlete.from',
						values: { coach: invite.coach, squad: invite.name }
					})}
				{:else}
					{t({
						locale: $localeStore,
						key: `invite.${invite.role}`,
						values: { squad: invite.name }
					})}
				{/if}
			</p>
			{#if invite.switches}
				<p class="text-fg-2" data-tid="invite-switch">
					{t({
						locale: $localeStore,
						key: 'invite.switch',
						values: { coach: memberName({ name: invite.current_coach, locale: $localeStore }) }
					})}
				</p>
			{/if}
			{#if nonNullish(toAccount)}
				<p class="text-fg-2">{t({ locale: $localeStore, key: toAccount.text })}</p>
			{:else if step === 'waiting'}
				<p class="text-fg-2" role="status" data-tid="invite-waiting">
					{t({ locale: $localeStore, key: 'invite.waiting' })}
				</p>
			{:else if step === 'ready' && athlete}
				<p class="text-xl">{t({ locale: $localeStore, key: 'invite.history' })}</p>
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
	{:else if step === 'ready' && athlete}
		<div class="divide-on-accent/20 flex flex-col divide-y">
			{#each ANSWERS as answer (answer.tid)}
				<ActionBar
					label={t({ locale: $localeStore, key: answer.label })}
					detail={t({ locale: $localeStore, key: answer.detail })}
					data-tid={answer.tid}
					disabled={busy}
					onclick={() => onJoin(answer.share)}
				/>
			{/each}
		</div>
	{:else if step === 'ready'}
		<ActionBar
			label={t({ locale: $localeStore, key: 'invite.join.coach' })}
			data-tid="invite-join"
			disabled={busy}
			onclick={() => onJoin()}
		/>
	{/if}
</section>
