<script lang="ts">
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadMembersProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { memberName } from '#lib/utils/invite.utils.js';
	import type { Snippet } from 'svelte';

	let { people, busy, onAccept, onDecline, onRemove }: SquadMembersProps = $props();
</script>

<!-- A person's line: the name, a quiet second line, the actions on the right. -->
{#snippet person(name: string | null, detail: string, actions?: Snippet)}
	<li class="border-line flex items-center gap-4 border-t py-4">
		<span class="min-w-0 flex-1">
			<span class="block truncate text-2xl">{memberName({ name, locale: $localeStore })}</span>
			<span class="text-fg-2 block text-sm">{detail}</span>
		</span>
		{#if actions}
			<span class="flex gap-4">{@render actions()}</span>
		{/if}
	</li>
{/snippet}

<Section title={t({ locale: $localeStore, key: 'coach.members.title' })} data-tid="squad-members">
	{#snippet action()}
		<span class="text-fg-2 tnum text-sm" data-tid="members-seats">
			{t({
				locale: $localeStore,
				key: 'coach.members.seats',
				values: { used: people.athletes, seats: people.seats }
			})}
		</span>
	{/snippet}

	{#if people.requests.length > 0}
		<h3 class="label">{t({ locale: $localeStore, key: 'coach.requests.title' })}</h3>
		{#if people.full}
			<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.requests.full' })}</p>
		{/if}
		<ul data-tid="join-requests">
			{#each people.requests as request (request.user_id)}
				{#snippet answers()}
					<TextButton
						label={t({ locale: $localeStore, key: 'coach.requests.accept' })}
						data-tid="request-accept"
						disabled={busy || people.full}
						onclick={() => onAccept(request)}
					/>
					<TextButton
						label={t({ locale: $localeStore, key: 'coach.requests.decline' })}
						data-tid="request-decline"
						disabled={busy}
						onclick={() => onDecline(request)}
					/>
				{/snippet}
				{@render person(request.name, t({ locale: $localeStore, key: 'nav.athlete' }), answers)}
			{/each}
		</ul>
	{/if}

	{#if people.members.length === 0}
		<p class="text-fg-2">{t({ locale: $localeStore, key: 'coach.members.empty' })}</p>
	{:else}
		<ul data-tid="members">
			{#each people.members as member (member.user_id)}
				{#snippet remove()}
					{#if member.removable}
						<TextButton
							label={t({ locale: $localeStore, key: 'coach.members.remove' })}
							data-tid="member-remove"
							disabled={busy}
							onclick={() => onRemove(member)}
						/>
					{/if}
				{/snippet}
				{@const role = t({ locale: $localeStore, key: `nav.${member.role}` })}
				{@render person(
					member.name,
					member.owner
						? `${role} · ${t({ locale: $localeStore, key: 'coach.members.owner' })}`
						: role,
					remove
				)}
			{/each}
		</ul>
	{/if}

	{#if people.left.length > 0}
		<h3 class="label">{t({ locale: $localeStore, key: 'coach.left.title' })}</h3>
		<ul data-tid="left-athletes">
			{#each people.left as gone (gone.user_id)}
				{@render person(gone.name, t({ locale: $localeStore, key: `coach.left.${gone.reason}` }))}
			{/each}
		</ul>
	{/if}
</Section>
