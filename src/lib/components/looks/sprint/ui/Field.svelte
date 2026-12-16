<script lang="ts">
	import { FIELD_ATTRS, type FieldKind } from '#lib/components/ui/field.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'value'> {
		id: string;
		label: string;
		value: string;
		kind: FieldKind;
		/** A line under the input that describes it, read with it. */
		hint?: Snippet;
	}

	let { id, label, value = $bindable(), kind, hint, ...rest }: Props = $props();
</script>

<!-- A labelled input on the asphalt with a thick base line that turns volt while it has the focus,
     and the line that describes it, if any. -->
<p class="flex flex-col gap-1.5">
	<label class="label" for={id}>{label}</label>
	<input
		{id}
		type="text"
		data-kind={kind}
		class="bg-bg-2 border-line focus:border-accent text-fg w-full border-0 border-b-4 px-4 py-3 outline-none"
		aria-describedby={nonNullish(hint) ? `${id}-hint` : undefined}
		{...FIELD_ATTRS[kind]}
		{...rest}
		bind:value
	/>
	{#if nonNullish(hint)}
		<span id="{id}-hint" class="text-fg-2 text-sm">{@render hint()}</span>
	{/if}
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
