<script lang="ts">
	import Avatar from '#lib/components/looks/spogliatoio/ui/Avatar.svelte';
	import { SPEAKERS, type Speaker } from '#lib/components/looks/spogliatoio/ui/speakers.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import type { Snippet } from 'svelte';
	import type { ClassValue, HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLDivElement> {
		/** Tempra or the coach; or `athlete`, by name; neither for the athlete's own, on the right. */
		from?: Speaker;
		athlete?: string;
		/** The small line over the text, when it is not the author's name. */
		who?: string;
		/** `h2` when that line titles the screen. */
		whoTag?: 'p' | 'h2';
		/** An older message under newer ones: drawn quieter. */
		faded?: boolean;
		class?: ClassValue;
		children: Snippet;
	}

	let {
		from,
		athlete,
		who,
		whoTag = 'p',
		faded = false,
		class: extra,
		children,
		...rest
	}: Props = $props();

	const author = $derived(
		nonNullish(from) ? t({ locale: $localeStore, key: SPEAKERS[from].key }) : athlete
	);
	const mine = $derived(isNullish(author));
</script>

<!-- One message of the thread: the coach's, the app's and other athletes' on the left with their
     avatar, the athlete's own on the right, on the lighter bubble with a volt edge. -->
<div
	class={[
		'flex max-w-[88%] items-end gap-2',
		mine ? 'self-end' : 'self-start',
		{ 'opacity-60': faded }
	]}
>
	{#if nonNullish(author)}
		<Avatar name={author} tone={nonNullish(from) ? SPEAKERS[from].tone : undefined} />
	{/if}
	<div
		class={[
			'min-w-0 px-3.5 pt-2.5 pb-2',
			mine
				? 'bg-bg-3 rounded-[20px_20px_6px_20px] shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--accent)_35%,transparent)]'
				: 'bg-bg-2 rounded-[20px_20px_20px_6px]',
			extra
		]}
		{...rest}
	>
		{#if nonNullish(who ?? author)}
			<svelte:element
				this={whoTag}
				class="text-fg-2 mb-1 text-xs font-semibold tracking-[.08em] uppercase"
			>
				{who ?? author}
			</svelte:element>
		{/if}
		{@render children()}
	</div>
</div>
