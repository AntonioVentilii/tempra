<script lang="ts">
	import type { Snippet } from 'svelte';

	/** One answer of a game: a full-bleed zone under the thumb. */
	interface Props {
		/** The accessible name, when the content alone does not say it. */
		label?: string;
		/** A Stroop ink to paint the zone with; chalk grey otherwise. */
		ink?: string;
		onclick: () => void;
		children: Snippet;
	}

	let { label, ink, onclick, children }: Props = $props();
</script>

<button
	class="font-display bg-bg-2 text-fg active:bg-bg-3 relative grid cursor-pointer place-items-center border-0 text-6xl leading-none font-extrabold transition-transform duration-100 active:scale-[.97]"
	style:background={ink}
	data-answer
	aria-label={label}
	{onclick}
>
	{@render children()}
</button>
