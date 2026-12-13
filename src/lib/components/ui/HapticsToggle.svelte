<script lang="ts">
	import { hapticsStore, setHaptics } from '#lib/stores/haptics.store.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		class?: ClassValue;
	}

	let { class: className }: Props = $props();
</script>

<label class={className}>
	<input
		type="checkbox"
		data-tid="haptics-toggle"
		checked={$hapticsStore}
		onchange={(e) => setHaptics(e.currentTarget.checked)}
	/>
	{t({ locale: $localeStore, key: 'haptics.label' })}
</label>
