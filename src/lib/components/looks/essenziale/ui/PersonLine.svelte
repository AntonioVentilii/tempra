<script lang="ts">
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { memberName } from '#lib/utils/invite.utils.js';
	import type { Snippet } from 'svelte';

	interface Props {
		/** The profile's name; none is said with a word for it. */
		name: string | null;
		/** The quiet second line; an athlete's by default. */
		detail?: string;
		/** The actions on the right, if any. */
		children?: Snippet;
	}

	let { name, detail, children }: Props = $props();

	const second = $derived(detail ?? t({ locale: $localeStore, key: 'nav.athlete' }));
</script>

<!-- A person in a coach's list: the name, a quiet second line, the actions on the right. -->
<li class="border-line flex items-center gap-4 border-t py-4">
	<span class="min-w-0 flex-1">
		<span class="block truncate text-2xl">{memberName({ name, locale: $localeStore })}</span>
		<span class="text-fg-2 block text-sm">{second}</span>
	</span>
	{#if children}
		<span class="flex gap-4">{@render children()}</span>
	{/if}
</li>
