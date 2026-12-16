<script lang="ts">
	import '#lib/components/looks/sprint/ui/slant.css';
	import LegalPage from '#lib/components/looks/sprint/ui/LegalPage.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { PrivacyProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { onEraseDevice }: PrivacyProps = $props();
</script>

<LegalPage page="privacy">
	<!-- Erasing is no race: outlined in the red of a miss, never the volt start line. -->
	<button
		type="button"
		class="slant slant-wide border-bad text-bad heading cursor-pointer self-start border-2 px-5 py-3 text-xl"
		data-tid="erase-device"
		onclick={onEraseDevice}
	>
		<span class="inline-block">
			{t({ locale: $localeStore, key: 'privacy.device.erase' })}
		</span>
	</button>
</LegalPage>
