<script lang="ts">
	import { INTERSTITIAL_MS } from '#lib/constants/config.constants.js';
	import { onMount } from 'svelte';

	interface Props {
		/** The word after the numbers: the start. */
		go: string;
	}

	let { go }: Props = $props();

	// 3, 2, 1, go, spread over the pause the block runner already takes before each game, so the
	// countdown changes nothing of the block's timing: it only draws that pause.
	const steps = $derived(['3', '2', '1', go]);
	let step = $state(0);

	onMount(() => {
		const tick = setInterval(
			() => (step = Math.min(step + 1, steps.length - 1)),
			INTERSTITIAL_MS / steps.length
		);

		return () => clearInterval(tick);
	});
</script>

<!-- Each step slams in; the last is the start word on red. Decoration: the game's name says what comes. -->
<div class="grid place-items-center" aria-hidden="true">
	{#key step}
		<span
			class={[
				'slam heading tnum leading-none',
				step === steps.length - 1
					? 'bg-bad text-on-accent -skew-x-12 px-7 text-[7rem]'
					: 'text-accent text-[14rem]'
			]}
		>
			{steps[step]}
		</span>
	{/key}
</div>

<style>
	.slam {
		animation: slam 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	@keyframes slam {
		from {
			scale: 3;
			opacity: 0;
			filter: blur(6px);
		}
	}
</style>
