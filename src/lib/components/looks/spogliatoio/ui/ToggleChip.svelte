<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'type' | 'checked' | 'children'> {
		checked: boolean;
		/** The label's words. */
		children: Snippet;
		/** Beside the label, inside the pill (the "i" of a switch). */
		after?: Snippet;
	}

	let { checked = $bindable(), children, after, ...rest }: Props = $props();
</script>

<!-- An on/off parameter as a pill: a real labelled checkbox, drawn as a dot that fills in volt. -->
<span
	class={[
		'has-focus-visible:outline-accent flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-sm font-semibold has-focus-visible:outline-2',
		checked ? 'bg-accent/16 text-accent' : 'bg-fg/7',
		{ 'pr-3': !after }
	]}
>
	<label class="flex cursor-pointer items-center gap-1.5 select-none">
		<input
			type="checkbox"
			class="checked:bg-accent checked:border-accent size-3.5 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-current"
			bind:checked
			{...rest}
		/>
		{@render children()}
	</label>
	{@render after?.()}
</span>
