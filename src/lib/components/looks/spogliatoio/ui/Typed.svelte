<script lang="ts">
	import { motionMs } from '#lib/utils/motion.utils.js';
	import { onMount, type Snippet } from 'svelte';
	import { backOut } from 'svelte/easing';
	import { scale } from 'svelte/transition';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	/** How long the three dots "type" before the message shows. */
	const TYPING_MS = 550;

	let typed = $state(false);

	onMount(() => {
		const timer = setTimeout(() => (typed = true), motionMs(TYPING_MS));

		return () => clearTimeout(timer);
	});
</script>

<!-- A message that someone types first: three dots, then the words. Under reduced motion the
     words come at once. -->
{#if typed}
	<div in:scale={{ start: 0.85, duration: motionMs(320), easing: backOut }}>
		{@render children()}
	</div>
{:else}
	<span class="inline-flex gap-1 px-0.5 py-1.5" aria-hidden="true">
		{#each [0, 150, 300] as delay (delay)}
			<i class="dot bg-fg-2 size-[7px] rounded-full" style:animation-delay="{delay}ms"></i>
		{/each}
	</span>
{/if}

<style>
	.dot {
		animation: typing 1.1s ease-in-out infinite;
	}

	@keyframes typing {
		0%,
		60%,
		100% {
			transform: translateY(0);
			opacity: 0.35;
		}

		30% {
			transform: translateY(-4px);
			opacity: 1;
		}
	}
</style>
