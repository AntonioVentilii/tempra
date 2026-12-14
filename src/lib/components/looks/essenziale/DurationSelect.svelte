<script lang="ts">
	import { formatDuration } from '#lib/utils/time.utils.js';
	import type { HTMLSelectAttributes } from 'svelte/elements';

	interface Props extends HTMLSelectAttributes {
		/** The lengths to choose from, in seconds. */
		durations: readonly number[];
		value: number;
	}

	let { durations, value = $bindable(), ...rest }: Props = $props();
</script>

<select bind:value {...rest}>
	{#each durations as seconds (seconds)}
		<option value={seconds}>{formatDuration(seconds)}</option>
	{/each}
</select>
