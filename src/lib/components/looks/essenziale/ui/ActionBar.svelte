<script lang="ts">
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends HTMLButtonAttributes {
		label: string;
		/** A smaller second line under the label. */
		detail?: string;
		/** Makes the bar a link to this address (a way in on the landing); the button attributes then do not apply. */
		href?: string;
	}

	let { label, detail, href, type = 'button', ...rest }: Props = $props();

	const BAR =
		'group bg-accent text-on-accent font-display flex min-h-[30dvh] w-full cursor-pointer items-center justify-between gap-4 px-6 pt-7 pb-[calc(--spacing(7)+env(safe-area-inset-bottom,0px))] text-left text-6xl leading-none font-extrabold no-underline disabled:cursor-default disabled:opacity-50';
</script>

<!-- The one action of a screen: a black bar across the bottom, label left, arrow right. -->
{#snippet content()}
	<span class="flex flex-col gap-2">
		<span>{label}</span>
		{#if nonNullish(detail)}
			<small class="font-body text-on-accent/60 text-base font-normal">{detail}</small>
		{/if}
	</span>
	<span
		aria-hidden="true"
		class="transition-transform duration-200 group-hover:translate-x-2 group-disabled:translate-x-0"
	>
		→
	</span>
{/snippet}

{#if isNullish(href)}
	<button {type} class={BAR} {...rest}>{@render content()}</button>
{:else}
	<a {href} class={BAR}>{@render content()}</a>
{/if}
