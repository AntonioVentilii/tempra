<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** The anchor a link lands on. */
		id?: string;
		open?: boolean;
		children: Snippet;
	}

	let { title, id, open = false, children }: Props = $props();
</script>

<!-- A section folded under its title: a hairline, the title, a plus that turns into a minus. -->
<details {id} {open} class="group border-line scroll-mt-4 border-b">
	<summary
		class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-xl font-semibold [&::-webkit-details-marker]:hidden"
	>
		{title}
		<span class="text-fg-2 text-2xl leading-none font-normal" aria-hidden="true">
			<span class="group-open:hidden">+</span><span class="hidden group-open:inline">−</span>
		</span>
	</summary>
	<div class="text-fg-2 max-w-prose pb-6">
		{@render children()}
	</div>
</details>
