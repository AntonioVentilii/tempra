<script lang="ts">
	import '#lib/components/looks/sprint/ui/slant.css';
	import '#lib/components/looks/sprint/ui/checker.css';
	import HapticsToggle from '#lib/components/ui/HapticsToggle.svelte';
	import LegalLinks from '#lib/components/ui/LegalLinks.svelte';
	import LocaleSelect from '#lib/components/ui/LocaleSelect.svelte';
	import LookSelect from '#lib/components/ui/LookSelect.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { tabs, hapticsSupported, version, look, onLook, children }: ShellProps = $props();

	// The device's settings are plates with a volt edge, like a lane's start block.
	const PLATE = 'bg-bg-3 border-accent border-l-4 px-3 py-2.5 font-semibold';
	const PICKER = `${PLATE} field-sizing-content cursor-pointer`;
</script>

<!-- A stadium at night: speed lines behind everything, the volt mark and the name slanted, the
     tabs as slanted plates. The lines stand still, so nothing moves behind a game but the game.
     --shell-header lets a view fill the first screen under the header. -->
<div class="mx-auto flex min-h-dvh max-w-3xl flex-col pb-4 [--shell-header:--spacing(16)]">
	<!-- As tall as the large viewport, so a phone's toolbar coming and going never resizes it. -->
	<div aria-hidden="true" class="speed pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh"></div>

	<header class="flex h-(--shell-header) items-center justify-between gap-3">
		<a
			href="/"
			class="heading flex items-center gap-2 text-3xl leading-none"
			aria-label={t({ locale: $localeStore, key: 'nav.home' })}
		>
			<img src="/logo.svg" alt="" class="size-8" />
			{t({ locale: $localeStore, key: 'app.name' })}
		</a>
		<nav class="flex gap-2">
			{#each tabs as tab (tab.href)}
				<a
					href={tab.href}
					class={[
						'slant heading px-3.5 pt-2 pb-1.5 text-lg leading-none',
						tab.active ? 'bg-accent text-on-accent' : 'bg-bg-3 text-fg-2'
					]}
					aria-current={tab.active ? 'page' : undefined}
				>
					<span class="inline-block">{tab.label}</span>
				</a>
			{/each}
		</nav>
	</header>

	<main class="flex flex-1 flex-col gap-8">
		{@render children()}
	</main>

	<footer class="mt-10 flex flex-col gap-2 text-sm">
		<div class="checker h-2.5 [--square:5px]" aria-hidden="true"></div>
		<!-- This device's settings: language, look, vibration. -->
		<div class="flex flex-wrap items-center gap-2 pt-1">
			<LocaleSelect class={PICKER} />
			<LookSelect
				class={PICKER}
				aria-label={t({ locale: $localeStore, key: 'look.label' })}
				data-tid="look-select"
				bind:value={() => look, onLook}
			/>
			{#if hapticsSupported}
				<HapticsToggle class="{PLATE} accent-accent flex cursor-pointer items-center gap-2" />
			{/if}
		</div>
		<div class="text-fg-2 flex flex-wrap items-center gap-x-4 text-xs">
			<LegalLinks class="hover:text-fg py-2 underline underline-offset-4" />
			<span class="tnum ml-auto py-2">
				{t({ locale: $localeStore, key: 'app.version' })}
				{version}
			</span>
		</div>
	</footer>
</div>

<style>
	/* Faint volt speed lines, slanted like the type. */
	.speed {
		background: repeating-linear-gradient(
			100deg,
			transparent 0 46px,
			color-mix(in srgb, var(--accent) 4.5%, transparent) 46px 48px,
			transparent 48px 120px
		);
	}
</style>
