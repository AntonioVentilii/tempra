<script lang="ts">
	interface Props {
		/** Share done, from 0 to 1. */
		share: number;
		label: string;
	}

	let { share, label }: Props = $props();
</script>

<!-- A thin black line across the top that fills as time goes; it scales, so a tick never relays out the page. -->
<div
	class="bg-fg/10 h-0.75 w-full overflow-hidden"
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(share * 100)}
>
	<i
		class="bg-fg block h-full origin-left transition-transform duration-300 ease-linear"
		style:transform="scaleX({share})"
	></i>
</div>
