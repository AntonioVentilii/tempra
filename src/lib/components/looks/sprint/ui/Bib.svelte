<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		/** The volt band printed across the top. */
		band: string;
		class?: ClassValue;
		children: Snippet;
	}

	let { band, class: extra, children }: Props = $props();
</script>

<!-- A race bib: a chalk plate, slightly crooked, a volt band, four safety pins, asphalt print. -->
<div class={['bib bg-fg text-on-accent relative pb-3 text-center', extra]}>
	<i class="pin top-12 left-5"></i><i class="pin top-12 right-5"></i>
	<i class="pin bottom-4 left-4"></i><i class="pin right-5 bottom-4"></i>
	<p class="heading bg-accent truncate px-3 pt-2 pb-1.5 text-lg tracking-[.14em]">{band}</p>
	{@render children()}
</div>

<style>
	.bib {
		clip-path: polygon(3% 0, 100% 0, 97% 100%, 0 100%);
	}

	.pin {
		position: absolute;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--bg);
		opacity: 0.8;
	}
</style>
