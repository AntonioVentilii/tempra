<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Where Tempo stands, so the tail points at him. */
		tail: 'down' | 'left';
		children: Snippet;
	}

	let { tail, children }: Props = $props();
</script>

<!-- What Tempo says: a light bubble with a tail. -->
<div
	class="bubble bg-fg text-on-accent relative rounded-2xl px-4 py-2 font-semibold"
	class:tail-down={tail === 'down'}
	class:tail-left={tail === 'left'}
>
	{@render children()}
</div>

<style>
	.bubble::after {
		content: '';
		position: absolute;
		width: 12px;
		height: 12px;
		border-radius: 2px;
		background: inherit;
	}

	.tail-down::after {
		left: 50%;
		bottom: -6px;
		transform: translateX(-50%) rotate(45deg);
	}

	.tail-left::after {
		left: -5px;
		top: 50%;
		transform: translateY(-50%) rotate(45deg);
	}
</style>
