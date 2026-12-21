<script lang="ts" generics="T extends string | number">
	import type { HTMLSelectAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLSelectAttributes, 'value'> {
		/** The values to choose from, in this order. */
		options: readonly T[];
		/** What each value reads as. */
		text: (value: T) => string;
		value: T;
	}

	let { options, text, value = $bindable(), ...rest }: Props = $props();
</script>

<select bind:value {...rest}>
	{#each options as option (option)}
		<option value={option}>{text(option)}</option>
	{/each}
</select>
