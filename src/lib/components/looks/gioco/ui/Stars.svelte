<script lang="ts">
	import Star from '#lib/components/looks/gioco/ui/Star.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { MAX_STARS } from '#lib/utils/progress.utils.js';
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	const STEPS = Array.from({ length: MAX_STARS }, (_, i) => i);

	interface Props {
		/** Stars earned, from 1 to `MAX_STARS`. */
		n: number;
		/** Width of each star in px, when `star` is left out. */
		size?: number;
		/** Draws one star itself (its size, how it arrives); gets its place and whether it is earned. */
		star?: Snippet<[step: number, on: boolean]>;
		class?: ClassValue;
	}

	let { n, size = 18, star, class: extra }: Props = $props();
</script>

<!-- A block's stars in a row, named once for assistive technology. -->
<span
	class={['flex', extra]}
	role="img"
	aria-label={t({ locale: $localeStore, key: 'progress.stars', values: { n, max: MAX_STARS } })}
>
	{#each STEPS as step (step)}
		{#if star}
			{@render star(step, step < n)}
		{:else}
			<Star on={step < n} {size} />
		{/if}
	{/each}
</span>
