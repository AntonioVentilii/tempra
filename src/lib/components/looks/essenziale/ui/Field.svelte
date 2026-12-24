<script lang="ts">
	import { FIELD_KIND, type FieldProps } from '#lib/components/ui/controls.js';

	let { id, label, value = $bindable(), kind, ...rest }: FieldProps = $props();
</script>

<!-- A labelled input with no box: a line under the text, the text as large as the screen allows. -->
<div class="flex flex-col gap-1">
	<label class="label" for={id}>{label}</label>
	<input
		{id}
		class="border-fg/20 focus:border-fg w-full border-0 border-b-2 bg-transparent py-1 outline-none"
		class:is-code={kind === 'code'}
		class:is-text={kind !== 'code'}
		type="text"
		{...FIELD_KIND[kind]}
		{...rest}
		bind:value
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
