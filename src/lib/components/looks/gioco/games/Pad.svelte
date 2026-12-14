<script lang="ts">
	import '#lib/components/looks/gioco/ui/press.css';
	import type { GameAnswerProps } from '#lib/types/look.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	// One answer of a Gioco game: a big rounded pad that presses down under the thumb (`press.css`,
	// on its own colour); a Trail cell is one too, square and disabled once done.
	type Props = GameAnswerProps & Pick<HTMLButtonAttributes, 'class' | 'disabled'>;

	let { label, ink, onclick, children, class: extra, disabled }: Props = $props();
</script>

<button
	class={[
		'press heading text-fg grid cursor-pointer place-items-center rounded-2xl border-0 bg-(--press) text-5xl leading-none [--press:var(--bg-3)] disabled:cursor-default disabled:opacity-25',
		extra
	]}
	style:--press={ink}
	data-answer
	aria-label={label}
	{disabled}
	{onclick}
>
	{@render children()}
</button>
