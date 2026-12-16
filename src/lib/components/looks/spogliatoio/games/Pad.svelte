<script lang="ts">
	import type { GameAnswerProps } from '#lib/types/look.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	// One answer of a Spogliatoio game: a large rounded pad, its ink or the bubble's ground, that
	// gives under the thumb; a Trail cell is one too, square and quiet once done.
	type Props = GameAnswerProps & Pick<HTMLButtonAttributes, 'class' | 'disabled'>;

	let { label, ink, onclick, children, class: extra, disabled }: Props = $props();
</script>

<button
	class={[
		'heading text-fg bg-bg-3 grid cursor-pointer place-items-center rounded-[var(--pad-radius,26px)] text-4xl leading-none transition-transform duration-100 active:scale-95 disabled:cursor-default disabled:opacity-25',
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
