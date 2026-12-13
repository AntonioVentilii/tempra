<script lang="ts">
	import { LOCALE_NAME, SUPPORTED_LOCALES, type Locale } from '#lib/constants/locale.constants.js';
	import { localeStore, setLocale } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		class?: ClassValue;
	}

	let { class: className }: Props = $props();
</script>

<select
	class={className}
	aria-label={t({ locale: $localeStore, key: 'lang.label' })}
	data-tid="locale-select"
	value={$localeStore}
	onchange={(e) => setLocale(e.currentTarget.value as Locale)}
>
	{#each SUPPORTED_LOCALES as locale (locale)}
		<option value={locale} lang={locale}>{LOCALE_NAME[locale]}</option>
	{/each}
</select>
