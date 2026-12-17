<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<!-- The chat: it scrolls inside the screen and, like any chat, opens on its newest message, which
     sits on the composer. The reversed column anchors the scroll at the bottom, so a new message
     stays in view with no script; the messages inside read top to bottom. -->
<div class="-mx-4 flex min-h-0 flex-1 flex-col-reverse overflow-y-auto px-4 py-4">
	<div class="flex flex-col gap-3">
		{@render children()}
	</div>
</div>
