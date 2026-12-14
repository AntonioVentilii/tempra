<script lang="ts">
	interface Props {
		/** How much of the bar is filled, from 0 to 1. */
		share: number;
		label: string;
		/** What the fill means in words, when the percent alone would not say it (XP of a level). */
		valuetext?: string;
	}

	let { share, label, valuetext }: Props = $props();
</script>

<!-- Gioco's bar: a rounded volt fill on a darker track, a labelled progressbar. -->
<div
	class="bg-bg-3 h-3 overflow-hidden rounded-full"
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(share * 100)}
	aria-valuetext={valuetext}
>
	<i class="bg-accent block h-full rounded-full" style:width="{share * 100}%"></i>
</div>
