<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLElement> {
		value: string | number;
		/** `huge` is the one number of a screen; `mid` a number in a row. */
		size: 'huge' | 'mid';
	}

	let { value, size, ...rest }: Props = $props();
</script>

<b class="tnum" class:huge={size === 'huge'} class:mid={size === 'mid'} {...rest}>{value}</b>

<style>
	b {
		display: block;
		font-family: var(--font-display);
		font-weight: 800;
	}

	.huge {
		font-size: clamp(8rem, 48vw, 13rem);
		line-height: 0.8;
		letter-spacing: -0.02em;
	}

	.mid {
		font-size: 2.4rem;
		line-height: 1;
	}
</style>
