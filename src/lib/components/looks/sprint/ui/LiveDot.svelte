<script lang="ts">
	interface Props {
		/** Something is going on now (the channel is up, someone is in a block): the dot blinks red like a broadcast; otherwise it stands grey. */
		on: boolean;
	}

	let { on }: Props = $props();
</script>

<i class={['size-2.5 shrink-0 rounded-full', on ? 'live bg-bad' : 'bg-fg-2']} aria-hidden="true"
></i>

<style>
	.live {
		animation: blink 1s steps(2) infinite;
	}

	@keyframes blink {
		50% {
			opacity: 0.2;
		}
	}
</style>
