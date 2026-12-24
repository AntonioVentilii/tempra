<script lang="ts">
	import '#lib/components/looks/sprint/ui/slant.css';
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<!-- A slanted plate of one fact (the streak, the record, a parameter), its words upright. -->
<span class="slant bg-bg-3 inline-flex items-center px-3.5 py-1.5">
	<span class="flex items-center gap-1.5">{@render children()}</span>
</span>
