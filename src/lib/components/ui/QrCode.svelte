<script lang="ts">
	import { qrPath } from '#lib/utils/qr.utils.js';

	interface Props {
		text: string;
		/** The accessible name: what the code opens. */
		label: string;
		class?: string;
	}

	let { text, label, class: extra = '' }: Props = $props();

	// Through a string, so a parent redrawn with the same text does not encode it again.
	const value = $derived(text);
	const qr = $derived(qrPath(value));
</script>

<!-- Dark on white in every look: cameras read a QR code the way it was made, not inverted. -->
<svg
	class="bg-white text-black {extra}"
	viewBox="0 0 {qr.size} {qr.size}"
	role="img"
	aria-label={label}
	shape-rendering="crispEdges"
	data-tid="qr-code"
>
	<path d={qr.path} fill="currentColor" />
</svg>
