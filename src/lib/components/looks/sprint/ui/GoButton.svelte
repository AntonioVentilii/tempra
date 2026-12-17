<script lang="ts">
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	type Size = 'md' | 'lg';

	/**
	 * A button; or, given only an `href`, a link that looks the same. `detail` follows the label for
	 * screen readers only, when the big word alone does not say what happens ("Via!").
	 */
	type Props = { label: string; detail?: string; size?: Size } & (
		(HTMLButtonAttributes & { href?: undefined }) | { href: string; type?: undefined }
	);

	let { label, detail, size = 'md', href, type = 'button', ...rest }: Props = $props();

	// The home's start line is the biggest thing on its screen; every other one is a step smaller.
	const SIZE: Record<Size, string> = {
		md: 'min-h-24 text-4xl',
		lg: 'min-h-36 text-8xl'
	};
	const go = $derived([
		'go heading bg-accent text-on-accent relative flex w-full -skew-x-6 cursor-pointer items-center justify-between gap-4 overflow-hidden px-8 py-3 text-left leading-none transition-transform duration-100 active:translate-x-2 active:scale-[.98] disabled:cursor-default disabled:opacity-50',
		SIZE[size]
	]);
</script>

{#snippet inside()}
	<span class="stripes" aria-hidden="true"></span>
	<span class="relative skew-x-6">
		{label}
		{#if nonNullish(detail)}<span class="sr-only">{detail}</span>{/if}
	</span>
	<span class="chevrons relative flex skew-x-6" aria-hidden="true"><i>›</i><i>›</i><i>›</i></span>
{/snippet}

<!-- Sprint's one action of a screen: a volt start line, stripes running past, chevrons pulling forward. -->
{#if isNullish(href)}
	<button {type} class={go} {...rest}>{@render inside()}</button>
{:else}
	<a {href} class={go}>{@render inside()}</a>
{/if}

<style>
	/* The stripes slide on the compositor: one tile wider than the button, moved by one tile. The
	   chevrons pull forward together. A disabled start stands still. */
	.stripes {
		position: absolute;
		inset: 0 -56px 0 0;
		background: repeating-linear-gradient(
			135deg,
			transparent 0 20px,
			color-mix(in srgb, var(--on-accent) 9%, transparent) 20px 40px
		);
		animation: stripes 0.9s linear infinite;
	}

	@keyframes stripes {
		to {
			translate: -56.57px 0;
		}
	}

	.chevrons {
		animation: pull 0.9s ease-in-out infinite;
	}

	.chevrons i {
		font-style: normal;
		margin-left: -0.02em;
	}

	.chevrons i:first-child {
		opacity: 0.35;
	}

	.chevrons i:nth-child(2) {
		opacity: 0.65;
	}

	@keyframes pull {
		50% {
			translate: 8px 0;
		}
	}

	.go:disabled .stripes,
	.go:disabled .chevrons {
		animation: none;
	}
</style>
