<script lang="ts">
	import Fold from '#lib/components/looks/essenziale/ui/Fold.svelte';
	import LegalPage from '#lib/components/looks/essenziale/ui/LegalPage.svelte';
	import { TERMS_SECTIONS } from '#lib/constants/legal.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { legalValues } from '#lib/utils/legal.utils.js';

	const values = $derived(legalValues({ locale: $localeStore }));
</script>

<LegalPage
	tid="terms"
	title={t({ locale: $localeStore, key: 'terms.title' })}
	lead={t({ locale: $localeStore, key: 'terms.lead' })}
	updated={t({ locale: $localeStore, key: 'terms.updated' })}
>
	{#each TERMS_SECTIONS as id (id)}
		<!-- Reports stay open: the footer link lands here and a closed section would hide the answer. -->
		<Fold
			{id}
			open={id === 'report'}
			title={t({ locale: $localeStore, key: `terms.${id}.title` as I18nKey })}
		>
			<p class="whitespace-pre-line">
				{t({ locale: $localeStore, key: `terms.${id}.text` as I18nKey, values })}
			</p>
		</Fold>
	{/each}
</LegalPage>
