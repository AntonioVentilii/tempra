<script lang="ts">
	interface Props {
		/** Share done, from 0 to 1. */
		share: number;
		label: string;
	}

	let { share, label }: Props = $props();

	const percent = $derived(Math.round(Math.min(1, Math.max(0, share)) * 100));
</script>

<!-- A thin black line across the top that fills as time goes. -->
<div
	class="bg-fg/10 h-0.75 w-full"
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={percent}
>
	<i class="bg-fg block h-full transition-[width] duration-300 ease-linear" style:width="{percent}%"
	></i>
</div>
