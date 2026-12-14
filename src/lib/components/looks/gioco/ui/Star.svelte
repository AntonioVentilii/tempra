<script lang="ts">
	interface Props {
		/** Earned: filled in volt; otherwise only a faint outline. */
		on: boolean;
		/** Width and height in px. */
		size: number;
	}

	let { on, size }: Props = $props();
</script>

<!-- One of a block's stars; whoever draws a row of them names it for assistive technology. -->
<svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" class="block" class:on>
	<path
		d="M24 4 L30 17 L44 18.5 L33.5 28 L36.5 42 L24 34.8 L11.5 42 L14.5 28 L4 18.5 L18 17 Z"
		stroke-width="2.5"
		stroke-linejoin="round"
	/>
</svg>

<style>
	path {
		fill: none;
		stroke: var(--line);
	}

	.on path {
		fill: var(--accent);
		stroke: var(--accent);
	}
</style>
