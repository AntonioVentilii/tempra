<script lang="ts">
	import type { GameAnswerProps } from '#lib/types/look.js';

	// One answer of a Gioco game: a big rounded pad that presses down under the thumb.
	let { label, ink, onclick, children }: GameAnswerProps = $props();
</script>

<button
	class="heading bg-bg-3 text-fg relative grid cursor-pointer place-items-center rounded-2xl border-0 text-5xl leading-none shadow-[0_5px_0_color-mix(in_srgb,var(--pad)_55%,black)] transition-transform duration-75 [--pad:var(--bg-3)] active:translate-y-1 active:shadow-none"
	style:background-color={ink}
	style:--pad={ink}
	data-answer
	aria-label={label}
	{onclick}
>
	{@render children()}
</button>
