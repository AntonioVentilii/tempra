<script lang="ts">
	import PersonLine from '#lib/components/looks/essenziale/ui/PersonLine.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { JoinRequest } from '#lib/types/config.js';
	import { t } from '#lib/utils/i18n.utils.js';

	interface Props {
		waiting: JoinRequest[];
		/** Whether the coach's seats are all taken: nobody can be let in until one frees. */
		full: boolean;
		busy: boolean;
		onAccept: (request: JoinRequest) => void;
		onDecline: (request: JoinRequest) => void;
	}

	let { waiting, full, busy, onAccept, onDecline }: Props = $props();
</script>

<!-- The athletes waiting for a seat, let in once one is free or declined. -->
{#if waiting.length > 0}
	<h3 class="label">{t({ locale: $localeStore, key: 'coach.requests.title' })}</h3>
	{#if full}
		<p class="text-fg-2 text-sm">{t({ locale: $localeStore, key: 'coach.requests.full' })}</p>
	{/if}
	<ul data-tid="join-requests">
		{#each waiting as request (request.user_id)}
			<PersonLine name={request.name}>
				<TextButton
					label={t({ locale: $localeStore, key: 'coach.requests.accept' })}
					data-tid="request-accept"
					disabled={busy || full}
					onclick={() => onAccept(request)}
				/>
				<TextButton
					label={t({ locale: $localeStore, key: 'coach.requests.decline' })}
					data-tid="request-decline"
					disabled={busy}
					onclick={() => onDecline(request)}
				/>
			</PersonLine>
		{/each}
	</ul>
{/if}
