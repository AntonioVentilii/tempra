<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		class?: ClassValue;
		children: Snippet;
	}

	let { class: extra, children }: Props = $props();
</script>

<!-- A small pill of one fact in a message (the level, a length, a game's score). -->
<span class={['bg-fg/7 rounded-full px-2.5 py-1 text-sm font-semibold', extra]}>
	{@render children()}
</span>
