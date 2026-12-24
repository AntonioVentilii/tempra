<script lang="ts">
	import PersonLine from '#lib/components/looks/essenziale/ui/PersonLine.svelte';
	import SeatsLine from '#lib/components/looks/essenziale/ui/SeatsLine.svelte';
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import WaitingList from '#lib/components/looks/essenziale/ui/WaitingList.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadMembersProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { people, busy, onAccept, onDecline, onRemove, onProgram }: SquadMembersProps = $props();
</script>

<Section title={t({ locale: $localeStore, key: 'coach.members.title' })} data-tid="squad-members">
	{#snippet action()}
		<!-- The seats are the owner's: a squad without one has none to count. -->
		{#if people.invitable.includes('athlete')}
			<SeatsLine athletes={people.athletes} seats={people.seats} />
		{/if}
	{/snippet}

	<WaitingList waiting={people.requests} full={people.full} {busy} {onAccept} {onDecline} />

	{#if people.members.length === 0}
		<p class="text-fg-2">{t({ locale: $localeStore, key: 'coach.members.empty' })}</p>
	{:else}
		<ul data-tid="members">
			{#each people.members as member (member.user_id)}
				{@const role = t({ locale: $localeStore, key: `nav.${member.role}` })}
				<PersonLine
					name={member.name}
					detail={member.owner
						? `${role} · ${t({ locale: $localeStore, key: 'coach.members.owner' })}`
						: role}
				>
					{#if member.role === 'athlete'}
						<TextButton
							label={t({ locale: $localeStore, key: 'coach.program.open' })}
							data-tid="member-program"
							onclick={() => onProgram(member)}
						/>
					{/if}
					{#if member.removable}
						<TextButton
							label={t({ locale: $localeStore, key: 'coach.members.remove' })}
							data-tid="member-remove"
							disabled={busy}
							onclick={() => onRemove(member)}
						/>
					{/if}
				</PersonLine>
			{/each}
		</ul>
	{/if}

	{#if people.left.length > 0}
		<h3 class="label">{t({ locale: $localeStore, key: 'coach.left.title' })}</h3>
		<ul data-tid="left-athletes">
			{#each people.left as gone (gone.user_id)}
				<PersonLine
					name={gone.name}
					detail={t({ locale: $localeStore, key: `coach.left.${gone.reason}` })}
				/>
			{/each}
		</ul>
	{/if}
</Section>
