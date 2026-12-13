<script lang="ts">
	import Brand from '#lib/components/ui/Brand.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { tabs }: Pick<ShellProps, 'tabs'> = $props();
</script>

<header class="flex items-center justify-between gap-3">
	<a href="/" class="no-underline" aria-label={t({ locale: $localeStore, key: 'nav.home' })}>
		<Brand />
	</a>
	<nav class="flex gap-0.5" aria-label={t({ locale: $localeStore, key: 'nav.home' })}>
		{#each tabs as tab (tab.href)}
			<a
				href={tab.href}
				class="font-display px-3.5 py-2 text-base font-extrabold tracking-[.06em] uppercase italic no-underline [clip-path:polygon(10%_0,100%_0,90%_100%,0_100%)] {tab.active
					? 'bg-accent text-on-accent'
					: 'bg-bg-3 text-fg-2'}"
				aria-current={tab.active ? 'page' : undefined}
			>
				{tab.label}
			</a>
		{/each}
	</nav>
</header>
