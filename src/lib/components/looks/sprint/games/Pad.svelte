<script lang="ts">
	import type { GameAnswerProps } from '#lib/types/look.js';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	// One answer of a Sprint game: a slanted block like a start number, in a Stroop ink or the
	// asphalt's top step; a Trail cell is one too, square and dimmed once done. The slant is a
	// skew, not a clip, so the focus ring follows it.
	type Props = GameAnswerProps & Pick<HTMLButtonAttributes, 'class' | 'disabled'>;

	let { label, ink, onclick, children, class: extra, disabled }: Props = $props();
</script>

<button
	class={[
		'pad heading text-fg bg-bg-3 grid -skew-x-6 cursor-pointer place-items-center border-0 text-5xl leading-none transition-transform duration-75 active:translate-x-1 active:scale-95 disabled:cursor-default disabled:opacity-25',
		extra
	]}
	style:background-color={ink}
	data-answer
	aria-label={label}
	{disabled}
	{onclick}
>
	<span class="skew-x-6">{@render children()}</span>
</button>

<style>
	/* The pads run up into place when a game starts. */
	.pad {
		animation: pad-in 0.35s both cubic-bezier(0.2, 1.4, 0.4, 1);
	}

	@keyframes pad-in {
		from {
			translate: 0 40px;
			opacity: 0;
		}
	}
</style>
