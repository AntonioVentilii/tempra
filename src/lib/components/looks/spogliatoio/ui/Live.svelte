<script lang="ts">
	interface Props {
		/** Live through Realtime; otherwise the slower poll. */
		on: boolean;
		label: string;
	}

	let { on, label }: Props = $props();
</script>

<!-- Whether the room is live: a pill with a blinking dot, volt when live, amber on the poll. -->
<span
	class={[
		'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-[.12em] uppercase',
		on ? 'text-accent bg-accent/12' : 'text-warn bg-warn/12'
	]}
>
	<i class="live-dot size-[7px] rounded-full bg-current"></i>
	{label}
</span>

<style>
	.live-dot {
		animation: blink 1.4s ease-in-out infinite;
	}

	@keyframes blink {
		50% {
			opacity: 0.3;
		}
	}
</style>
