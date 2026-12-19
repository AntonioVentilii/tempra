<script lang="ts" generics="T extends string">
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import type { HTMLSelectAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLSelectAttributes, 'value'> {
		/** Every value with what it reads as, in the order the select lists them. */
		choices: Record<T, I18nKey>;
		value: T;
	}

	let { choices, value = $bindable(), ...rest }: Props = $props();
</script>

<select bind:value {...rest}>
	{#each Object.keys(choices) as T[] as option (option)}
		<option value={option}>{t({ locale: $localeStore, key: choices[option] })}</option>
	{/each}
</select>
