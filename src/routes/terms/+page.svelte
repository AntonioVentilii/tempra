<script lang="ts">
	import { PAGE_VIEWS } from '#lib/components/looks/pages.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';

	const Terms = PAGE_VIEWS.terms;
</script>

<svelte:head>
	<title>
		{t({ locale: $localeStore, key: 'terms.title' })} · {t({
			locale: $localeStore,
			key: 'app.name'
		})}
	</title>
</svelte:head>

<Terms />
