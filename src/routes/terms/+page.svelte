<script lang="ts">
	import { VIEWS } from '#lib/components/looks/index.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';

	const Terms = VIEWS.screens.terms;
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
