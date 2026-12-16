<script lang="ts">
	import { qrPath } from '#lib/utils/qr.utils.js';

	interface Props {
		text: string;
		/** The accessible name: what the code opens. */
		label: string;
		class?: string;
	}

	let { text, label, class: extra = '' }: Props = $props();

	// A phone's camera wants four modules of quiet light around the code.
	const QUIET = 4;
	const qr = $derived(qrPath(text));
</script>

<!-- Dark on white in every look: cameras read a QR code the way it was made, not inverted. -->
<svg
	class="bg-white text-black {extra}"
	viewBox="{-QUIET} {-QUIET} {qr.size + 2 * QUIET} {qr.size + 2 * QUIET}"
	role="img"
	aria-label={label}
	shape-rendering="crispEdges"
	data-tid="qr-code"
>
	<path d={qr.path} fill="currentColor" />
</svg>
