<script lang="ts">
	import { INTERSTITIAL_MS } from '#lib/constants/config.constants.js';
	import { onMount } from 'svelte';

	interface Props {
		/** The word after the numbers: the start. */
		go: string;
	}

	let { go }: Props = $props();

	// 3, 2, 1, go, spread over the pause the block runner already takes before each game
	// (INTERSTITIAL_MS), so the countdown changes nothing of the block's timing: it only draws it.
	const NUMBERS = ['3', '2', '1'];
	let step = $state(0);

	const going = $derived(step === NUMBERS.length);

	onMount(() => {
		const tick = setInterval(
			() => {
				step++;

				if (step === NUMBERS.length) {
					clearInterval(tick);
				}
			},
			INTERSTITIAL_MS / (NUMBERS.length + 1)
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
				going ? 'bg-bad text-on-accent -skew-x-12 px-7 text-[7rem]' : 'text-accent text-[14rem]'
			]}
		>
			{going ? go : NUMBERS[step]}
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
		}
	}
</style>
