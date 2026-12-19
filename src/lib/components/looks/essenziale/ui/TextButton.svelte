<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		label: string;
	}

	let { label, type = 'button', ...rest }: Props = $props();
</script>

<!-- A quiet secondary action: small grey underlined text, never competing with the black bar. -->
<button
	{type}
	class="text-fg-2 hover:text-fg aria-pressed:text-fg cursor-pointer self-start text-sm underline underline-offset-4 aria-pressed:font-bold"
	{...rest}
>
	{label}
</button>
