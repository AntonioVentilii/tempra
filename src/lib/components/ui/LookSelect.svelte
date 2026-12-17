<script lang="ts">
	import { localeStore } from '#lib/stores/locale.store.js';
	import { LOOKS, type LookId } from '#lib/types/look.js';
	import { lookCopyOf } from '#lib/utils/look.utils.js';
	import type { HTMLSelectAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLSelectAttributes, 'value'> {
		value: LookId;
	}

	let { value = $bindable(), ...rest }: Props = $props();
</script>

<!-- Every look, by name: the device's picker in the footer and the coach's squad default. -->
<select bind:value {...rest}>
	{#each LOOKS as id (id)}
		<option value={id}>{lookCopyOf({ id, locale: $localeStore }).name}</option>
	{/each}
</select>
