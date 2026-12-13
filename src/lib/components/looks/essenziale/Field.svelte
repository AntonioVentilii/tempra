<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends HTMLInputAttributes {
		id: string;
		label: string;
		value: string;
	}

	let { id, label, value = $bindable(), class: extra = '', ...rest }: Props = $props();
</script>

<!-- A labelled input drawn as a line, not a box. -->
<div class="flex flex-col gap-1">
	<label class="text-fg-2 text-sm" for={id}>{label}</label>
	<input
		{id}
		type="text"
		class="border-line focus:border-fg w-full border-b bg-transparent py-2 text-lg {extra}"
		bind:value
		{...rest}
	/>
</div>
