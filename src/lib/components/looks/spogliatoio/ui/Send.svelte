<script lang="ts">
	import Arrow from '#lib/components/looks/spogliatoio/ui/Arrow.svelte';
	import { isNullish } from '#lib/utils/nullish.utils.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	/** A button; or, given only an `href`, a link that looks the same. */
	type Props = { label: string } & (
		(HTMLButtonAttributes & { href?: undefined }) | { href: string; type?: undefined }
	);

	let { label, href, type = 'button', ...rest }: Props = $props();

	const PILL =
		'send heading bg-accent text-on-accent flex min-h-[70px] w-full cursor-pointer items-center justify-between gap-3 rounded-full py-2 pr-2.5 pl-6 text-left text-[1.75rem] leading-none transition-transform active:scale-[.97] disabled:cursor-default disabled:opacity-50';
</script>

<!-- Spogliatoio's one action of a screen: the send button of the chat, a volt pill with the arrow
     in a dark disc at its end. -->
{#snippet body()}
	<span>{label}</span>
	<span
		class="send-disc bg-on-accent text-accent grid size-[52px] shrink-0 place-items-center rounded-full"
	>
		<Arrow />
	</span>
{/snippet}

{#if isNullish(href)}
	<button {type} class={PILL} {...rest}>{@render body()}</button>
{:else}
	<a {href} class={PILL}>{@render body()}</a>
{/if}

<style>
	.send-disc {
		transition: transform 0.2s ease;
	}

	.send:hover .send-disc {
		transform: translateX(4px) rotate(-20deg);
	}
</style>
