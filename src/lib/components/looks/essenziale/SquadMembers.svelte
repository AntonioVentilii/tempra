<script lang="ts">
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadMembersProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { athletesIn, canRemove, hasFreeSeat } from '#lib/utils/invite.utils.js';
	import type { Snippet } from 'svelte';

	let { people, busy, onAccept, onDecline, onRemove }: SquadMembersProps = $props();

	const free = $derived(hasFreeSeat(people));
</script>

<!-- A person's line: the name, a quiet second line, the actions on the right. -->
{#snippet person(name: string | null, detail: string, actions: Snippet)}
	<li class="border-line flex items-center gap-4 border-t py-4">
		<span class="min-w-0 flex-1">
			<span class="block truncate text-2xl">
				{name ?? t({ locale: $localeStore, key: 'coach.members.unnamed' })}
			</span>
			<span class="text-fg-2 block text-sm">{detail}</span>
		</span>
		<span class="flex gap-4">{@render actions()}</span>
	</li>
{/snippet}

<Section title={t({ locale: $localeStore, key: 'coach.members.title' })} data-tid="squad-members">
	{#snippet action()}
		<span class="text-fg-2 tnum text-sm" data-tid="members-seats">
			{t({
				locale: $localeStore,
				key: 'coach.members.seats',
				values: { used: athletesIn(people), seats: people.seats }
			})}
		</span>
	{/snippet}

	{#if people.requests.length > 0}
		<h3 class="label">{t({ locale: $localeStore, key: 'coach.requests.title' })}</h3>
		{#if !free}
			<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.requests.full' })}</p>
		{/if}
		<ul data-tid="join-requests">
			{#each people.requests as request (request.user_id)}
				{#snippet answers()}
					<TextButton
						label={t({ locale: $localeStore, key: 'coach.requests.accept' })}
						data-tid="request-accept"
						disabled={busy || !free}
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
					{#if canRemove({ member, people })}
						<TextButton
							label={t({ locale: $localeStore, key: 'coach.members.remove' })}
							data-tid="member-remove"
							disabled={busy}
							onclick={() => onRemove(member)}
						/>
					{/if}
				{/snippet}
				{@render person(
					member.name,
					[
						t({ locale: $localeStore, key: `nav.${member.role}` }),
						...(member.owner ? [t({ locale: $localeStore, key: 'coach.members.owner' })] : [])
					].join(' · '),
					remove
				)}
			{/each}
		</ul>
	{/if}
</Section>
