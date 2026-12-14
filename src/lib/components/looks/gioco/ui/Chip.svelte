<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		class?: ClassValue;
		children: Snippet;
	}

	let { class: extra, children }: Props = $props();
</script>

<!-- A small rounded box of one fact (the clock, the points, the streak), icon and words in a row. -->
<span
	class={[
		'bg-bg-2 border-line flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-semibold',
		extra
	]}
>
	{@render children()}
</span>
