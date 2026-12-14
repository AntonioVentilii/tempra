<script lang="ts">
	import HapticsToggle from '#lib/components/ui/HapticsToggle.svelte';
	import LegalLinks from '#lib/components/ui/LegalLinks.svelte';
	import LocaleSelect from '#lib/components/ui/LocaleSelect.svelte';
	import LookSelect from '#lib/components/ui/LookSelect.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { tabs, hapticsSupported, version, look, onLook, children }: ShellProps = $props();

	// The footer's pickers: small underlined words that open the native list.
	const PICKER =
		'field-sizing-content cursor-pointer appearance-none bg-transparent py-3 underline underline-offset-4';
</script>

<!-- Almost no chrome: the screen's one thing fills the page, header and footer stay quiet.
     --shell-header lets a view fill the first screen under the header. -->
<div class="mx-auto flex min-h-dvh max-w-3xl flex-col [--shell-header:--spacing(14)]">
	<header class="flex h-(--shell-header) items-center justify-between gap-3">
		<a
			href="/"
			class="font-display flex items-center gap-2 text-2xl leading-none font-extrabold"
			aria-label={t({ locale: $localeStore, key: 'nav.home' })}
		>
			<!-- The app icon is the mark: black ink with the volt spike, already served for the tab. -->
			<img src="/favicon.svg" alt="" class="size-7" />
			{t({ locale: $localeStore, key: 'app.name' })}
		</a>
		<nav class="flex">
			{#each tabs as tab (tab.href)}
				<a
					href={tab.href}
					class="p-3 font-semibold {tab.active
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
		<LocaleSelect class={PICKER} />
		<LookSelect
			class={PICKER}
			aria-label={t({ locale: $localeStore, key: 'look.label' })}
			data-tid="look-select"
			bind:value={() => look, onLook}
		/>
		{#if hapticsSupported}
			<HapticsToggle class="accent-fg flex cursor-pointer items-center gap-1.5 py-3" />
		{/if}
		<LegalLinks class="py-3" />
		<span class="tnum ml-auto py-3">
			{t({ locale: $localeStore, key: 'app.version' })}
			{version}
		</span>
	</footer>
</div>
