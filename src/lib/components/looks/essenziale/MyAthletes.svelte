<script lang="ts">
	import HandleInvite from '#lib/components/looks/essenziale/ui/HandleInvite.svelte';
	import PendingInvites from '#lib/components/looks/essenziale/ui/PendingInvites.svelte';
	import PersonLine from '#lib/components/looks/essenziale/ui/PersonLine.svelte';
	import SeatsLine from '#lib/components/looks/essenziale/ui/SeatsLine.svelte';
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import WaitingList from '#lib/components/looks/essenziale/ui/WaitingList.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { MyAthletesProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let {
		athletes,
		busy,
		onInviteHandle,
		onCancelInvite,
		onAccept,
		onDecline,
		onRemove,
		onProgram
	}: MyAthletesProps = $props();
</script>

<!-- The coach's athletes outside any squad: invited by handle, held, waiting for a seat. -->
<Section title={t({ locale: $localeStore, key: 'coach.athletes.title' })} data-tid="my-athletes">
	{#snippet action()}
		<SeatsLine athletes={athletes.athletes} seats={athletes.seats} />
	{/snippet}
	<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.athletes.text' })}</p>
	<HandleInvite id="avulso-handle" {busy} onInvite={onInviteHandle} />
	<PendingInvites invites={athletes.invites} {busy} onCancel={onCancelInvite} />
	<WaitingList waiting={athletes.waiting} full={athletes.full} {busy} {onAccept} {onDecline} />
	{#if athletes.avulso.length === 0}
		<p class="text-fg-2">{t({ locale: $localeStore, key: 'coach.athletes.empty' })}</p>
	{:else}
		<ul data-tid="avulso-athletes">
			{#each athletes.avulso as athlete (athlete.user_id)}
				<PersonLine name={athlete.name}>
					<TextButton
						label={t({ locale: $localeStore, key: 'coach.program.open' })}
						data-tid="avulso-program"
						onclick={() => onProgram(athlete)}
					/>
					<TextButton
						label={t({ locale: $localeStore, key: 'coach.members.remove' })}
						data-tid="avulso-remove"
						disabled={busy}
						onclick={() => onRemove(athlete)}
					/>
				</PersonLine>
			{/each}
		</ul>
	{/if}
</Section>
