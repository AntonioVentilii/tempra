<script lang="ts">
	interface Props {
		text: string;
		as: 'h1' | 'h2';
	}

	let { text, as }: Props = $props();
</script>

<!-- The one word a screen says, in the display face: upright and as written, not shouted. -->
<svelte:element this={as} class="headline">{text}</svelte:element>

<style>
	.headline {
		margin: 0;
		font: 800 clamp(4rem, 22vw, 8rem) / 0.85 var(--font-display);
		font-style: normal;
		text-transform: none;
		letter-spacing: -0.01em;
		overflow-wrap: anywhere;
	}
</style>
