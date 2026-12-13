<script lang="ts">
	import { PRIVACY_SECTIONS } from '#lib/constants/privacy.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { PrivacyProps } from '#lib/types/look.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { isLegalDraft, privacyValues } from '#lib/utils/legal.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';

	let { onEraseDevice }: PrivacyProps = $props();

	const values = $derived(privacyValues({ locale: $localeStore }));
</script>

<article class="card flex flex-col gap-3" data-tid="privacy">
	<h1 class="text-4xl font-extrabold">{t({ locale: $localeStore, key: 'privacy.title' })}</h1>
	<p class="max-w-prose">{t({ locale: $localeStore, key: 'privacy.lead' })}</p>

	{#if isLegalDraft()}
		<p class="badge badge-warn self-start whitespace-normal" data-tid="legal-draft">
			{t({ locale: $localeStore, key: 'legal.draft' })}
		</p>
	{/if}

	<div class="flex flex-col">
		{#each PRIVACY_SECTIONS as section (section.title)}
			<details class="border-line border-t py-2.5">
				<summary class="font-display cursor-pointer text-lg font-bold tracking-[.04em] uppercase">
					{t({ locale: $localeStore, key: section.title })}
				</summary>
				{#if nonNullish(section.text)}
					<p class="text-fg-2 mt-1.5 max-w-prose text-sm">
						{t({ locale: $localeStore, key: section.text, values })}
					</p>
				{/if}
				{#if nonNullish(section.items)}
					<ul class="text-fg-2 mt-1.5 flex max-w-prose list-disc flex-col gap-1 pl-5 text-sm">
						{#each section.items as item (item)}
							<li>{t({ locale: $localeStore, key: item, values })}</li>
						{/each}
					</ul>
				{/if}
			</details>
		{/each}
	</div>

	<button
		class="btn btn-ghost self-start px-3 py-2 text-sm"
		data-tid="erase-device"
		onclick={onEraseDevice}
	>
		{t({ locale: $localeStore, key: 'privacy.device.erase' })}
	</button>

	<p class="text-fg-2 text-xs">{t({ locale: $localeStore, key: 'privacy.updated' })}</p>
</article>
