<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLElement> {
		/** A form when the composer submits it (the join). */
		as?: 'div' | 'form';
		children: Snippet;
	}

	let { as = 'div', children, ...rest }: Props = $props();
</script>

<!-- A screen of the room: exactly the screen under the header, so the thread scrolls inside it and
     the composer stays at the bottom. -->
<svelte:element this={as} class="flex h-[calc(100dvh-var(--shell-header))] flex-col" {...rest}>
	{@render children()}
</svelte:element>
