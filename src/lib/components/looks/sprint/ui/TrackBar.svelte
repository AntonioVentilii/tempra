<script lang="ts">
	interface Props {
		/** How much is done, from 0 to 1. */
		share: number;
		label: string;
	}

	let { share, label }: Props = $props();

	const done = $derived(Math.min(1, Math.max(0, share)));
</script>

<!-- Sprint's bar: a volt run over a striped track, a labelled progressbar; it scales, so a tick
     never relays out the page. -->
<div
	class="track h-3 w-full overflow-hidden"
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(done * 100)}
>
	<i
		class="bg-accent block h-full origin-left transition-transform duration-300 ease-linear"
		style:transform="scaleX({done})"
	></i>
</div>

<style>
	.track {
		background: repeating-linear-gradient(135deg, var(--bg-3) 0 8px, var(--bg-2) 8px 16px);
	}
</style>
