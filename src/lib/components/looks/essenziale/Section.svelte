<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLElement> {
		title: string;
		/** A quiet action on the right of the title. */
		action?: Snippet;
		children: Snippet;
	}

	let { title, action, children, class: extra = '', ...rest }: Props = $props();
</script>

<!-- One part of the coach page: no box, only air above it and a small grey title. -->
<section class="flex flex-col gap-4 pt-12 {extra}" {...rest}>
	<header class="flex items-baseline justify-between gap-3">
		<h2 class="text-fg-2 font-body text-sm font-normal tracking-normal normal-case not-italic">
			{title}
		</h2>
		{@render action?.()}
	</header>
	{@render children()}
</section>
