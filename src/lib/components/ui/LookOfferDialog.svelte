<script module lang="ts">
	/** The id of the offer's title: each look gives it to its heading. */
	export const LOOK_OFFER_TITLE_ID = 'look-offer-title';
</script>

<script lang="ts">
	import type { LookOfferProps } from '#lib/types/look.js';
	import { onMount, type Snippet } from 'svelte';

	interface Props extends LookOfferProps {
		children: Snippet;
	}

	let { current, onAnswer, children }: Props = $props();

	let dialog: HTMLDialogElement;

	// Modal: focus moves in and stays until an answer; Escape answers "keep it".
	onMount(() => dialog.showModal());
</script>

<!-- "Ti piace così?" for every look: the whole screen, modal; the look draws what is inside. -->
<dialog
	bind:this={dialog}
	class="bg-bg text-fg m-0 h-dvh max-h-none w-full max-w-none p-0 backdrop:bg-transparent"
	aria-labelledby={LOOK_OFFER_TITLE_ID}
	data-tid="look-offer"
	oncancel={(e) => {
		e.preventDefault();
		onAnswer(current);
	}}
>
	{@render children()}
</dialog>
