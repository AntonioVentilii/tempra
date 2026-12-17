<script lang="ts">
	import type { GameAnswerProps } from '#lib/types/look.js';

	// One answer of a Spogliatoio game: a large rounded pad, its ink or the bubble's ground, that
	// gives under the thumb; a Trail cell is one too, square (its rounding follows its size) and
	// quiet once done.
	let { label, ink, onclick, children, class: extra, disabled }: GameAnswerProps = $props();
</script>

<button
	class={[
		'heading text-fg bg-bg-3 grid cursor-pointer place-items-center rounded-[min(26px,22%)] text-4xl leading-none transition-transform duration-100 active:scale-95 disabled:cursor-default disabled:opacity-25',
		extra
	]}
	style:background={ink}
	data-answer
	aria-label={label}
	{disabled}
	{onclick}
>
	{@render children()}
</button>
