<script lang="ts">
	import { ATHLETE_NAME_MAX, SQUAD_CODE_LENGTH } from '#lib/constants/config.constants.js';
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Kind = 'code' | 'name' | 'text';

	interface Props extends Omit<HTMLInputAttributes, 'value'> {
		id: string;
		label: string;
		value: string;
		/** `code` a squad code: large, spaced, in capitals, never autofilled; `name` an athlete's; `text` any other line. */
		kind: Kind;
	}

	let { id, label, value = $bindable(), kind, ...rest }: Props = $props();

	/** What every input of a kind takes, so a view passes only what is its own. */
	const BY_KIND: Record<Kind, HTMLInputAttributes> = {
		code: {
			inputmode: 'text',
			autocomplete: 'off',
			autocapitalize: 'characters',
			spellcheck: false,
			maxlength: SQUAD_CODE_LENGTH
		},
		name: { maxlength: ATHLETE_NAME_MAX, autocomplete: 'given-name' },
		text: {}
	};
</script>

<!-- A labelled input in a rounded box that lights up in volt while it has the focus. -->
<p class="flex flex-col gap-1.5">
	<label class="label" for={id}>{label}</label>
	<input
		{id}
		type="text"
		data-kind={kind}
		class="bg-bg-2 border-line focus:border-accent w-full rounded-2xl border-2 px-4 py-3 outline-none"
		{...BY_KIND[kind]}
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
