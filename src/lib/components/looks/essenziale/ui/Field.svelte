<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'value'> {
		id: string;
		label: string;
		value: string;
		/** `code` is a squad code, huge and spaced; `text` a name. */
		kind: 'code' | 'text';
	}

	let { id, label, value = $bindable(), kind, ...rest }: Props = $props();
</script>

<!-- A labelled input with no box: a line under the text, the text as large as the screen allows. -->
<div class="flex flex-col gap-1">
	<label class="label" for={id}>{label}</label>
	<input
		{id}
		class="border-fg/20 focus:border-fg w-full border-0 border-b-2 bg-transparent py-1 outline-none"
		class:is-code={kind === 'code'}
		class:is-text={kind === 'text'}
		type="text"
		bind:value
		{...rest}
	/>
</div>

<style>
	.is-code {
		font: 800 3.75rem / 1 var(--font-display);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.is-text {
		font: 500 1.875rem / 1.2 var(--font-body);
	}
</style>
