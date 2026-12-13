<script lang="ts">
	import HapticsToggle from '#lib/components/ui/HapticsToggle.svelte';
	import LegalLinks from '#lib/components/ui/LegalLinks.svelte';
	import LocaleSelect from '#lib/components/ui/LocaleSelect.svelte';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { ShellProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';

	let { hapticsSupported, version }: Pick<ShellProps, 'hapticsSupported' | 'version'> = $props();
</script>

<footer class="text-fg-2 flex flex-wrap items-center justify-between gap-2 text-xs">
	{#if hapticsSupported}
		<HapticsToggle class="flex cursor-pointer items-center gap-1.5 py-1" />
	{/if}
	<span class="ml-auto flex flex-wrap items-center gap-3">
		<LegalLinks class="text-fg-2" />
		<label class="flex cursor-pointer items-center gap-1.5">
			<svg
				viewBox="0 0 24 24"
				class="size-4"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				aria-hidden="true"
			>
				<circle cx="12" cy="12" r="9" />
				<path
					d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9s1.3-6.3 3.8-9z"
				/>
			</svg>
			<LocaleSelect class="text-fg-2 cursor-pointer bg-transparent py-1 underline" />
		</label>
		<span class="tnum">{t({ locale: $localeStore, key: 'app.version' })} {version}</span>
	</span>
</footer>
