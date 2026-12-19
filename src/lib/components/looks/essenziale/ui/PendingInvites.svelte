<script lang="ts">
	import PersonLine from '#lib/components/looks/essenziale/ui/PersonLine.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { SquadPerson } from '#lib/types/config.js';
	import { t } from '#lib/utils/i18n.utils.js';

	interface Props {
		invites: SquadPerson[];
		busy: boolean;
		onCancel: (person: SquadPerson) => void;
	}

	let { invites, busy, onCancel }: Props = $props();
</script>

<!-- The people invited by handle who have not answered yet, each invite taken back on demand. -->
{#if invites.length > 0}
	<h3 class="label">{t({ locale: $localeStore, key: 'coach.handle.pending' })}</h3>
	<ul data-tid="handle-invites">
		{#each invites as invite (invite.user_id)}
			<PersonLine name={invite.name}>
				<TextButton
					label={t({ locale: $localeStore, key: 'coach.handle.cancel' })}
					data-tid="handle-invite-cancel"
					disabled={busy}
					onclick={() => onCancel(invite)}
				/>
			</PersonLine>
		{/each}
	</ul>
{/if}
