<script lang="ts">
	import HapticsToggle from '#lib/components/ui/HapticsToggle.svelte';
	import LegalLinks from '#lib/components/ui/LegalLinks.svelte';
	import LocaleSelect from '#lib/components/ui/LocaleSelect.svelte';
	import LookSelect from '#lib/components/ui/LookSelect.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { tabs, hapticsSupported, version, look, onLook, children }: ShellProps = $props();

	// The device's settings in the footer: pills on the footer's card.
	const PILL =
		'bg-bg-3 field-sizing-content cursor-pointer rounded-full px-3.5 py-2 font-semibold appearance-none';
</script>

<!-- The room's frame: the mark and the two rooms (athlete, coach) as a pill switch on top, the page,
     and the device's settings on a card at the end. --shell-header lets a room fill the first
     screen under the header. -->
<div class="mx-auto flex min-h-dvh max-w-3xl flex-col [--shell-header:--spacing(16)]">
	<header class="flex h-(--shell-header) items-center justify-between gap-3">
		<a
			href="/"
			class="heading flex items-center gap-2 text-2xl leading-none"
			aria-label={t({ locale: $localeStore, key: 'nav.home' })}
		>
			<img src="/favicon.svg" alt="" class="size-8 rounded-[10px]" />
			{t({ locale: $localeStore, key: 'app.name' })}
		</a>
		<nav class="bg-bg-2 flex rounded-full p-1">
			{#each tabs as tab (tab.href)}
				<a
					href={tab.href}
					class={[
						'rounded-full px-4 py-2 text-sm font-semibold',
						tab.active ? 'bg-accent text-on-accent' : 'text-fg-2'
					]}
					aria-current={tab.active ? 'page' : undefined}
				>
					{tab.label}
				</a>
			{/each}
		</nav>
	</header>

	<main class="flex flex-1 flex-col gap-8">
		{@render children()}
	</main>

	<footer
		class="bg-bg-2 -mx-4 mt-10 flex flex-col gap-2 rounded-t-[26px] px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] text-sm"
	>
		<div class="flex flex-wrap items-center gap-2">
			<LocaleSelect class={PILL} />
			<LookSelect
				class={PILL}
				aria-label={t({ locale: $localeStore, key: 'look.label' })}
				data-tid="look-select"
				bind:value={() => look, onLook}
			/>
			{#if hapticsSupported}
				<HapticsToggle
					class="bg-bg-3 accent-accent flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 font-semibold"
				/>
			{/if}
		</div>
		<div class="text-fg-2 flex flex-wrap items-center gap-x-4 px-1 text-xs">
			<LegalLinks class="hover:text-fg py-2 underline underline-offset-4" />
			<span class="tnum ml-auto py-2">
				{t({ locale: $localeStore, key: 'app.version' })}
				{version}
			</span>
		</div>
	</footer>
</div>
