<script lang="ts">
	import { FIELD_ATTRS, type FieldKind } from '#lib/components/ui/field.js';
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'value'> {
		id: string;
		label: string;
		value: string;
		kind: FieldKind;
	}

	let { id, label, value = $bindable(), kind, ...rest }: Props = $props();
</script>

<!-- A labelled input in a rounded box that lights up in volt while it has the focus. -->
<p class="flex flex-col gap-1.5">
	<label class="label" for={id}>{label}</label>
	<input
		{id}
		type="text"
		data-kind={kind}
		class="bg-bg-2 border-line focus:border-accent w-full rounded-2xl border-2 px-4 py-3 outline-none"
		{...FIELD_ATTRS[kind]}
		{...rest}
		bind:value
	/>
</p>

<style>
	[data-kind='code'] {
		font: italic 800 2.75rem / 1 var(--font-display);
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	[data-kind='name'],
	[data-kind='text'] {
		font: 600 1.375rem / 1.2 var(--font-body);
	}
</style>
