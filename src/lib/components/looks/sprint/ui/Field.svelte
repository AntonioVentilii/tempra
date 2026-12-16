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

<!-- A labelled input on the asphalt with a thick base line that turns volt while it has the focus. -->
<p class="flex flex-col gap-1.5">
	<label class="label" for={id}>{label}</label>
	<input
		{id}
		type="text"
		data-kind={kind}
		class="bg-bg-2 border-line focus:border-accent text-fg w-full border-0 border-b-4 px-4 py-3 outline-none"
		{...FIELD_ATTRS[kind]}
		{...rest}
		bind:value
	/>
</p>

<style>
	/* A code reads like a bib number; a name like the one printed under it. */
	[data-kind='code'] {
		font: italic 800 3rem / 1 var(--font-display);
		letter-spacing: 0.2em;
		text-transform: uppercase;
	}

	[data-kind='name'] {
		font: italic 800 1.75rem / 1.1 var(--font-display);
		text-transform: uppercase;
	}
</style>
