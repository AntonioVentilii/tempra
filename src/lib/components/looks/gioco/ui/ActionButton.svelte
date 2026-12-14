<script lang="ts">
	import { isNullish } from '#lib/utils/nullish.utils.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	/** A button; or, given only an `href`, a link that looks the same. */
	type Props = { label: string } & (
		(HTMLButtonAttributes & { href?: undefined }) | { href: string; type?: undefined }
	);

	let { label, href, type = 'button', ...rest }: Props = $props();

	// Volt on a darker volt step: the button sits on its own shadow and presses down into it.
	const PRESS =
		'heading bg-accent text-on-accent block w-full cursor-pointer rounded-2xl px-6 py-4 text-center text-3xl shadow-[0_5px_0_color-mix(in_srgb,var(--accent)_50%,var(--bg))] transition-transform active:translate-y-1 active:shadow-none disabled:cursor-default disabled:opacity-50';
</script>

<!-- Gioco's one action of a screen. -->
{#if isNullish(href)}
	<button {type} class={PRESS} {...rest}>{label}</button>
{:else}
	<a {href} class={PRESS}>{label}</a>
{/if}
