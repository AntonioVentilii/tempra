<script lang="ts">
	import type { GameAnswerProps } from '#lib/types/look.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	// One answer of a Gioco game: a big rounded pad that presses down under the thumb; a Trail
	// cell is one too, square and disabled once done.
	type Props = GameAnswerProps & Pick<HTMLButtonAttributes, 'class' | 'disabled'>;

	let { label, ink, onclick, children, class: extra, disabled }: Props = $props();
</script>

<button
	class={[
		'heading text-fg grid cursor-pointer place-items-center rounded-2xl border-0 bg-(--pad) text-5xl leading-none shadow-[0_5px_0_color-mix(in_srgb,var(--pad)_55%,black)] transition-[translate,opacity] duration-75 [--pad:var(--bg-3)] active:translate-y-1 active:shadow-none disabled:cursor-default disabled:opacity-25 disabled:shadow-none',
		extra
	]}
	style:--pad={ink}
	data-answer
	aria-label={label}
	{disabled}
	{onclick}
>
	{@render children()}
</button>
