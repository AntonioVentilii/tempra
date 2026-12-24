<script lang="ts">
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	interface Props {
		start: string;
		end?: string;
	}

	let { start, end }: Props = $props();
</script>

<!-- The small grey line at the top of a screen: what it belongs to, left; who or when, right. -->
<p class="text-fg-2 flex justify-between gap-4 text-sm">
	<span class="min-w-0 truncate">{start}</span>
	{#if nonNullish(end)}
		<span class="min-w-0 truncate">{end}</span>
	{/if}
</p>
