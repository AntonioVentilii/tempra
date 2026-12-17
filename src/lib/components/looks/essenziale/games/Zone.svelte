<script lang="ts">
	import type { GameAnswerProps } from '#lib/types/look.js';

	// One answer of a game: a full-bleed zone under the thumb.
	let { label, ink, onclick, children, class: extra, disabled }: GameAnswerProps = $props();
</script>

<button
	class={[
		'font-display bg-bg-2 text-fg active:bg-bg-3 relative grid cursor-pointer place-items-center border-0 text-6xl leading-none font-extrabold transition-transform duration-100 active:scale-[.97] disabled:cursor-default disabled:opacity-25',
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
