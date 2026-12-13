<script lang="ts">
	import Fold from '#lib/components/looks/essenziale/ui/Fold.svelte';
	import LegalPage from '#lib/components/looks/essenziale/ui/LegalPage.svelte';
	import { PRIVACY_SECTIONS } from '#lib/constants/privacy.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { PrivacyProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { legalValues } from '#lib/utils/legal.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { onEraseDevice }: PrivacyProps = $props();

	const values = $derived(legalValues({ locale: $localeStore }));
</script>

<LegalPage
	tid="privacy"
	title={t({ locale: $localeStore, key: 'privacy.title' })}
	lead={t({ locale: $localeStore, key: 'privacy.lead' })}
	updated={t({ locale: $localeStore, key: 'privacy.updated' })}
>
	{#each PRIVACY_SECTIONS as section (section.title)}
		<Fold title={t({ locale: $localeStore, key: section.title })}>
			{#if nonNullish(section.text)}
				<p>{t({ locale: $localeStore, key: section.text, values })}</p>
			{/if}
			{#if nonNullish(section.items)}
				<ul class="flex list-disc flex-col gap-2 pl-5">
					{#each section.items as item (item)}
						<li>{t({ locale: $localeStore, key: item, values })}</li>
					{/each}
				</ul>
			{/if}
		</Fold>
	{/each}

	<button
		class="text-bad self-start py-4 font-semibold underline underline-offset-4"
		data-tid="erase-device"
		onclick={onEraseDevice}
	>
		{t({ locale: $localeStore, key: 'privacy.device.erase' })}
	</button>
</LegalPage>
