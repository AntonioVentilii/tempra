<script lang="ts">
	import { PAGE_VIEWS } from '#lib/components/looks/pages.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import { clearLocal } from '#lib/utils/storage.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';

	const Privacy = PAGE_VIEWS.privacy;

	// Stores read localStorage once at load, so a reload is the simplest full reset.
	const eraseDevice = () => {
		if (!window.confirm(t({ locale: $localeStore, key: 'privacy.device.confirm' }))) {
			return;
		}

		clearLocal({ keep: ['locale'] });
		toast(t({ locale: $localeStore, key: 'privacy.device.erased' }));
		setTimeout(() => window.location.reload(), 800);
	};
</script>

<svelte:head>
	<title>
		{t({ locale: $localeStore, key: 'privacy.title' })} · {t({
			locale: $localeStore,
			key: 'app.name'
		})}
	</title>
</svelte:head>

<Privacy onEraseDevice={eraseDevice} />
