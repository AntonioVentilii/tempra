<script lang="ts">
	import LegalPage from '#lib/components/looks/essenziale/ui/LegalPage.svelte';
	import TextButton from '#lib/components/looks/essenziale/ui/TextButton.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { PrivacyProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { onEraseDevice }: PrivacyProps = $props();
</script>

<LegalPage page="privacy">
	<TextButton
		label={t({ locale: $localeStore, key: 'privacy.device.erase' })}
		data-tid="erase-device"
		onclick={onEraseDevice}
	/>
</LegalPage>
