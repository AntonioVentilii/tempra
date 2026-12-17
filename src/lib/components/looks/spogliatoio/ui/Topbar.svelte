<script lang="ts">
	import { initialsOf } from '#lib/utils/format.utils.js';
	import type { Snippet } from 'svelte';

	interface Props {
		/** The squad: its name, and its initials on a volt badge. */
		title: string;
		/** A line under the name: the squad's code, who is there. */
		sub?: Snippet;
		/** Right side: the live pill, an action. */
		end?: Snippet;
	}

	let { title, sub, end }: Props = $props();
</script>

<!-- The top of a chat: whose room this is. -->
<div class="border-line -mx-4 flex items-center gap-3 border-b px-4 pt-2 pb-3">
	<span
		class="heading bg-accent text-on-accent grid size-10 shrink-0 place-items-center rounded-[14px] text-lg"
		aria-hidden="true"
	>
		{initialsOf(title)}
	</span>
	<div class="min-w-0 flex-1">
		<h2 class="truncate text-[1.35rem] leading-none">{title}</h2>
		{#if sub}
			<p class="text-fg-2 mt-1 text-sm">{@render sub()}</p>
		{/if}
	</div>
	{@render end?.()}
</div>
