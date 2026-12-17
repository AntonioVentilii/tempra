<script lang="ts">
	import LegalPage from '#lib/components/looks/spogliatoio/ui/LegalPage.svelte';
	import { UNDER_AVATAR } from '#lib/components/looks/spogliatoio/ui/thread.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { PrivacyProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { onEraseDevice }: PrivacyProps = $props();
</script>

<LegalPage page="privacy">
	<!-- Erasing is no message to send: an outlined pill in the colour of a mistake, never volt. -->
	<button
		type="button"
		class={[
			'border-bad text-bad cursor-pointer self-start rounded-full border-2 px-5 py-2.5 font-semibold',
			UNDER_AVATAR
		]}
		data-tid="erase-device"
		onclick={onEraseDevice}
	>
		{t({ locale: $localeStore, key: 'privacy.device.erase' })}
	</button>
</LegalPage>
