<script lang="ts">
	import HapticsToggle from '#lib/components/ui/HapticsToggle.svelte';
	import LegalLinks from '#lib/components/ui/LegalLinks.svelte';
	import LocaleSelect from '#lib/components/ui/LocaleSelect.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { tabs, hapticsSupported, version, children }: ShellProps = $props();
</script>

<!-- Almost no chrome: the screen's one thing fills the page, header and footer stay quiet.
     --shell-header lets a view fill the first screen under the header. -->
<div class="mx-auto flex min-h-dvh max-w-3xl flex-col [--shell-header:--spacing(14)]">
	<header class="flex h-(--shell-header) items-center justify-between gap-3">
		<a
			href="/"
			class="font-display text-fg flex items-center gap-2 text-2xl leading-none font-extrabold no-underline"
			aria-label={t({ locale: $localeStore, key: 'nav.home' })}
		>
			<!-- The app icon is the mark: black ink with the volt spike, already served for the tab. -->
			<img src="/favicon.svg" alt="" class="size-7" />
			{t({ locale: $localeStore, key: 'app.name' })}
		</a>
		<nav class="flex" aria-label={t({ locale: $localeStore, key: 'nav.home' })}>
			{#each tabs as tab (tab.href)}
				<a
					href={tab.href}
					class="px-3 py-3 font-semibold no-underline {tab.active
						? 'text-fg underline decoration-2 underline-offset-8'
						: 'text-fg-2'}"
					aria-current={tab.active ? 'page' : undefined}
				>
					{tab.label}
				</a>
			{/each}
		</nav>
	</header>

	<main class="flex flex-1 flex-col gap-10">
		{@render children()}
	</main>

	<!-- Small grey type after the page: it never competes with the screen's one action. -->
	<footer class="text-fg-2 flex flex-wrap items-center gap-x-4 text-xs">
		<LocaleSelect
			class="text-fg-2 cursor-pointer appearance-none bg-transparent py-3 underline underline-offset-4"
		/>
		{#if hapticsSupported}
			<HapticsToggle class="accent-fg flex cursor-pointer items-center gap-1.5 py-3" />
		{/if}
		<LegalLinks class="text-fg-2 py-3" />
		<span class="tnum ml-auto py-3">
			{t({ locale: $localeStore, key: 'app.version' })}
			{version}
		</span>
	</footer>
</div>
