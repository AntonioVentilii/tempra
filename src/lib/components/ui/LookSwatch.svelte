<script lang="ts">
	import type { LookId } from '#lib/types/look.js';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		id: LookId;
		class?: ClassValue;
	}

	let { id, class: extra }: Props = $props();
</script>

<!-- A look's swatch: it wears the look's own tokens, so it shows its ground and its accent. -->
<span
	data-look={id}
	aria-hidden="true"
	class={['bg-bg border-line flex shrink-0 items-center justify-center rounded-full border', extra]}
>
	<span class="bg-accent size-4 rounded-full"></span>
</span>
