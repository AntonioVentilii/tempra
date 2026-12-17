<script lang="ts">
	import HapticsToggle from '#lib/components/ui/HapticsToggle.svelte';
	import LocaleSelect from '#lib/components/ui/LocaleSelect.svelte';
	import LookSelect from '#lib/components/ui/LookSelect.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import type { ClassValue } from 'svelte/elements';

	interface Props extends Pick<ShellProps, 'hapticsSupported' | 'look' | 'onLook'> {
		/** The language and look pickers, drawn the look's way. */
		pickerClass: ClassValue;
		/** The vibration switch, drawn the look's way. */
		toggleClass: ClassValue;
	}

	let { hapticsSupported, look, onLook, pickerClass, toggleClass }: Props = $props();
</script>

<!-- This device's settings, in the footer of every shell: language, look, vibration. The shell
     places them and gives the classes; their order and hooks are the same in every look. -->
<LocaleSelect class={pickerClass} />
<LookSelect
	class={pickerClass}
	aria-label={t({ locale: $localeStore, key: 'look.label' })}
	data-tid="look-select"
	bind:value={() => look, onLook}
/>
{#if hapticsSupported}
	<HapticsToggle class={toggleClass} />
{/if}
