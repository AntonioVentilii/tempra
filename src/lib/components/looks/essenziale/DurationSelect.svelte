<script lang="ts">
	import { formatDuration } from '#lib/utils/time.utils.js';
	import type { HTMLSelectAttributes } from 'svelte/elements';

	interface Props extends HTMLSelectAttributes {
		id: string;
		/** The lengths to choose from, in seconds. */
		durations: readonly number[];
		value: number;
	}

	let { id, durations, value = $bindable(), ...rest }: Props = $props();
</script>

<select {id} bind:value {...rest}>
	{#each durations as seconds (seconds)}
		<option value={seconds}>{formatDuration(seconds)}</option>
	{/each}
</select>
