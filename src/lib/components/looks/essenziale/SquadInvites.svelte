<script lang="ts">
	import HandleInvite from '#lib/components/looks/essenziale/ui/HandleInvite.svelte';
	import PendingInvites from '#lib/components/looks/essenziale/ui/PendingInvites.svelte';
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import QrCode from '#lib/components/ui/QrCode.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadRole } from '#lib/types/config.js';
	import type { SquadInvitesProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';

	let {
		links,
		invitable,
		handleInvites,
		busy,
		onCreate,
		onCopy,
		onRevoke,
		onInviteHandle,
		onCancelInvite
	}: SquadInvitesProps = $props();
</script>

<!-- A role's link: made on demand, then copied or revoked. -->
{#snippet controls(role: SquadRole)}
	<div class="flex flex-wrap gap-x-6 gap-y-3">
		{#if isNullish(links[role])}
			<TextButton
				label={t({ locale: $localeStore, key: 'coach.invite.create' })}
				data-tid="invite-create-{role}"
				disabled={busy}
				onclick={() => onCreate(role)}
			/>
		{:else}
			<TextButton
				label={t({ locale: $localeStore, key: 'coach.invite.copy' })}
				data-tid="invite-copy-{role}"
				onclick={() => onCopy(role)}
			/>
			<TextButton
				label={t({ locale: $localeStore, key: 'coach.invite.revoke' })}
				data-tid="invite-revoke-{role}"
				disabled={busy}
				onclick={() => onRevoke(role)}
			/>
		{/if}
	</div>
{/snippet}

{#if invitable.length > 0}
	<Section title={t({ locale: $localeStore, key: 'coach.invite.title' })} data-tid="squad-invites">
		{#if invitable.includes('athlete')}
			<p class="text-fg-2 max-w-prose text-sm">
				{t({ locale: $localeStore, key: 'coach.invite.athletes.text' })}
			</p>
			{#if nonNullish(links.athlete)}
				<QrCode
					text={links.athlete}
					label={t({ locale: $localeStore, key: 'coach.invite.qr' })}
					class="w-48"
				/>
			{/if}
			{@render controls('athlete')}
			<HandleInvite id="squad-handle" {busy} onInvite={onInviteHandle} />
			<PendingInvites invites={handleInvites} {busy} onCancel={onCancelInvite} />
		{/if}

		{#if invitable.includes('coach')}
			<h3 class="pt-6 text-xl">{t({ locale: $localeStore, key: 'coach.invite.coach.title' })}</h3>
			<p class="text-fg-2 max-w-prose text-sm">
				{t({ locale: $localeStore, key: 'coach.invite.coach.text' })}
			</p>
			{@render controls('coach')}
		{/if}
	</Section>
{/if}
