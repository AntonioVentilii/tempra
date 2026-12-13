<script lang="ts">
	import Fold from '#lib/components/looks/essenziale/ui/Fold.svelte';
	import LegalPage from '#lib/components/looks/essenziale/ui/LegalPage.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { PRIVACY_SECTIONS } from '#lib/constants/privacy.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { PrivacyProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { privacyValues } from '#lib/utils/legal.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { onEraseDevice }: PrivacyProps = $props();

	const values = $derived(privacyValues({ locale: $localeStore }));
</script>

<LegalPage page="privacy">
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

	<TextButton
		label={t({ locale: $localeStore, key: 'privacy.device.erase' })}
		data-tid="erase-device"
		onclick={onEraseDevice}
	/>
</LegalPage>
