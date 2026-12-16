<script lang="ts">
	import { FIELD_KIND, type FieldKind } from '#lib/components/ui/field.js';
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'value'> {
		id: string;
		label: string;
		value: string;
		kind: FieldKind;
	}

	let { id, label, value = $bindable(), kind, ...rest }: Props = $props();
</script>

<!-- A labelled line of the composer: a pill on the room's ground that lights up in volt. -->
<p class="flex flex-col gap-1.5">
	<label class="text-fg-2 px-1 text-xs font-semibold tracking-[.12em] uppercase" for={id}>
		{label}
	</label>
	<input
		{id}
		type="text"
		data-kind={kind}
		class="bg-bg text-fg placeholder:text-fg-2 focus:border-accent w-full rounded-full border-2 border-transparent px-5 py-3 outline-none"
		{...FIELD_KIND[kind]}
		{...rest}
		bind:value
	/>
</p>

<style>
	[data-kind='code'] {
		font: italic 800 2.25rem / 1 var(--font-display);
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	[data-kind='name'],
	[data-kind='text'] {
		font: 500 1.125rem / 1.2 var(--font-body);
	}
</style>
