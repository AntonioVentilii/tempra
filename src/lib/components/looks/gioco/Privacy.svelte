<script lang="ts">
	import LegalPage from '#lib/components/looks/gioco/ui/LegalPage.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { PrivacyProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { onEraseDevice }: PrivacyProps = $props();
</script>

<LegalPage page="privacy">
	<!-- Erasing is no play: outlined in the colour of a mistake, never volt. -->
	<button
		type="button"
		class="border-bad text-bad heading self-start rounded-2xl border-2 px-5 py-3 text-xl transition-transform active:translate-y-0.5"
		data-tid="erase-device"
		onclick={onEraseDevice}
	>
		{t({ locale: $localeStore, key: 'privacy.device.erase' })}
	</button>
</LegalPage>
