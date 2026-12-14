<script lang="ts">
	import '#lib/components/looks/gioco/ui/press.css';
	import Tempo from '#lib/components/looks/gioco/ui/Tempo.svelte';
	import HapticsToggle from '#lib/components/ui/HapticsToggle.svelte';
	import LegalLinks from '#lib/components/ui/LegalLinks.svelte';
	import LocaleSelect from '#lib/components/ui/LocaleSelect.svelte';
	import LookSelect from '#lib/components/ui/LookSelect.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { tabs, hapticsSupported, version, look, onLook, children }: ShellProps = $props();

	// Both of the device's pickers are the same chip.
	const PICKER = 'bg-bg-3 field-sizing-content cursor-pointer rounded-xl px-3 py-2.5 font-semibold';
</script>

<!-- A night arena: a cool glow from above, Tempo as the mark, the tabs as chips that press.
     --shell-header lets a view fill the first screen under the header. -->
<div class="mx-auto flex min-h-dvh max-w-3xl flex-col pb-4 [--shell-header:--spacing(18)]">
	<div
		aria-hidden="true"
		class="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[60dvh] bg-[radial-gradient(110%_92%_at_50%_0%,color-mix(in_srgb,var(--cool)_10%,var(--bg)),transparent_70%)]"
	></div>

	<header class="flex h-(--shell-header) items-center justify-between gap-3">
		<a
			href="/"
			class="heading flex items-center gap-1 text-3xl"
			aria-label={t({ locale: $localeStore, key: 'nav.home' })}
		>
			<!-- The mark holds a stride, still: Tempo moves where it means something, not on every screen. -->
			<span class="[&_*]:animate-none!"><Tempo mood="run" size={44} /></span>
			{t({ locale: $localeStore, key: 'app.name' })}
		</a>
		<nav class="flex gap-2">
			{#each tabs as tab (tab.href)}
				<a
					href={tab.href}
					class="heading press rounded-xl border-2 px-4 py-2.5 text-lg leading-none [--press-depth:3px] {tab.active
						? 'bg-accent border-accent text-on-accent'
						: 'border-line text-fg-2 [--press:var(--line)]'}"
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

	<footer class="bg-bg-2 mt-10 flex flex-col gap-2 rounded-2xl p-3 text-sm">
		<!-- This device's settings, as chips: language, look, vibration. -->
		<div class="flex flex-wrap items-center gap-2">
			<LocaleSelect class={PICKER} />
			<LookSelect
				class={PICKER}
				aria-label={t({ locale: $localeStore, key: 'look.label' })}
				data-tid="look-select"
				bind:value={() => look, onLook}
			/>
			{#if hapticsSupported}
				<HapticsToggle
					class="bg-bg-3 accent-accent flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 font-semibold"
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
