<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<!-- Where the athlete answers: a card under the thread, at the bottom of the screen. -->
<div
	class="bg-bg-2 -mx-4 flex flex-col gap-3 rounded-t-[26px] px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
>
	{@render children()}
</div>
