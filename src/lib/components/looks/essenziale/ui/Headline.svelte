<script lang="ts">
	interface Props {
		text: string;
		as: 'h1' | 'h2';
	}

	let { text, as }: Props = $props();
</script>

<!-- The one word a screen says, as large as the screen allows ("Pronti?", a game's name). -->
<svelte:element this={as} class="headline">{text}</svelte:element>

<style>
	/* Size and leading only: face, case and tracking come from the look's heading tokens. */
	.headline {
		font-size: clamp(4rem, 22vw, 8rem);
		line-height: 0.85;
		overflow-wrap: anywhere;
	}
</style>
