<script lang="ts">
	import '#lib/components/looks/gioco/ui/press.css';
	import { isNullish } from '#lib/utils/nullish.utils.js';
	import type { ActionProps } from '#lib/components/ui/controls.js';

	let { label, href, type = 'button', ...rest }: ActionProps = $props();

	// Volt on its darker step (`press.css`): the button presses down into it.
	const PRESS =
		'press heading bg-accent text-on-accent block w-full cursor-pointer rounded-2xl px-6 py-4 text-center text-3xl disabled:cursor-default disabled:opacity-50';
</script>

<!-- Gioco's one action of a screen. -->
{#if isNullish(href)}
	<button {type} class={PRESS} {...rest}>{label}</button>
{:else}
	<a {href} class={PRESS}>{label}</a>
{/if}
