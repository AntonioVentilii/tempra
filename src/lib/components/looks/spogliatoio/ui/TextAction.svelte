<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Props = { label: string } & HTMLButtonAttributes;

	let { label, ...rest }: Props = $props();
</script>

<!-- A small action in volt capitals beside a title: refresh, close, more. -->
<button
	class="text-accent cursor-pointer py-1 text-xs font-semibold tracking-[.08em] uppercase"
	{...rest}
>
	{label}
</button>
