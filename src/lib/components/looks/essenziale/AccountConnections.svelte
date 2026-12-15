<script lang="ts">
	import Section from '#lib/components/looks/essenziale/ui/Section.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { PROVIDER_NAMES } from '#lib/constants/account.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { SIGN_IN_PROVIDERS } from '#lib/types/account.js';
	import type { ProfileProps } from '#lib/types/look.js';
	import { providerState } from '#lib/utils/account.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	type Props = Pick<
		ProfileProps,
		'email' | 'providers' | 'connections' | 'busy' | 'onLink' | 'onUnlink'
	>;

	let { email, providers, connections, busy, onLink, onUnlink }: Props = $props();
</script>

<!-- Every way into this account: the e-mail code always, each provider tied, to tie, or coming soon. -->
<Section title={t({ locale: $localeStore, key: 'account.connections' })} data-tid="connections">
	<p class="text-fg-2 max-w-prose text-sm">
		{t({ locale: $localeStore, key: 'account.connections.lead' })}
	</p>
	<ul class="divide-line border-line flex flex-col divide-y border-y">
		<li class="flex flex-col py-3">
			<span>{t({ locale: $localeStore, key: 'account.connections.email' })}</span>
			<span class="text-fg-2 text-sm">{email}</span>
		</li>
		{#each SIGN_IN_PROVIDERS as provider (provider)}
			{@const linked = connections?.linked.find((one) => one.provider === provider)}
			{@const state = providerState({ providers, provider })}
			<!-- Tie-able only once both the account's providers and the project's are known. -->
			{@const tieable = !linked && nonNullish(connections) && state === 'on'}
			<li class="flex items-center justify-between gap-3 py-3" data-tid="connection-{provider}">
				<div class="flex flex-col">
					<span>{PROVIDER_NAMES[provider]}</span>
					<span class="text-fg-2 text-sm">
						{#if linked}
							{linked.email}
						{:else if state === 'soon'}
							{t({ locale: $localeStore, key: 'account.provider.soon' })}
						{:else if tieable}
							{t({ locale: $localeStore, key: 'account.connections.none' })}
						{/if}
					</span>
				</div>
				{#if linked}
					{#if connections?.canUnlink}
						<TextButton
							label={t({ locale: $localeStore, key: 'account.connections.unlink' })}
							data-tid="unlink-{provider}"
							disabled={busy}
							onclick={() => onUnlink(linked)}
						/>
					{/if}
				{:else if tieable}
					<TextButton
						label={t({ locale: $localeStore, key: 'account.connections.link' })}
						data-tid="link-{provider}"
						disabled={busy}
						onclick={() => onLink(provider)}
					/>
				{/if}
			</li>
		{/each}
	</ul>
</Section>
