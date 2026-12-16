<script lang="ts">
	import LookSelect from '#lib/components/ui/LookSelect.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	type Props = Pick<ShellProps, 'look' | 'onLook'> & { class?: string };

	let { look, onLook, class: extra }: Props = $props();
</script>

<!-- This device's look, in every look's footer next to the language. -->
<LookSelect
	class={extra}
	aria-label={t({ locale: $localeStore, key: 'look.label' })}
	data-tid="look-select"
	bind:value={() => look, onLook}
/>
