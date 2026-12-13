<script lang="ts">
	import { PAGE_VIEWS } from '#lib/components/looks/pages.js';
	import { ERASE_KEEP_KEYS } from '#lib/constants/storage.constants.js';
	import { forgetAnalytics } from '#lib/services/analytics.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import { clearLocal } from '#lib/utils/storage.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';

	const Privacy = PAGE_VIEWS.privacy;

	// Stores read localStorage once at load, so a reload is the simplest full reset. The usage
	// statistics this device sent go too; an erasure the server could not take yet stays queued.
	const eraseDevice = async () => {
		if (!window.confirm(t({ locale: $localeStore, key: 'privacy.device.confirm' }))) {
			return;
		}

		await forgetAnalytics();
		clearLocal({ keep: ERASE_KEEP_KEYS });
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

<Privacy onEraseDevice={() => void eraseDevice()} />
