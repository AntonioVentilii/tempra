<script lang="ts">
	import '#lib/components/looks/gioco/ui/press.css';
	import { isNullish } from '#lib/utils/nullish.utils.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	/** A button; or, given only an `href`, a link that looks the same. */
	type Props = { label: string } & (
		(HTMLButtonAttributes & { href?: undefined }) | { href: string; type?: undefined }
	);

	let { label, href, type = 'button', ...rest }: Props = $props();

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
