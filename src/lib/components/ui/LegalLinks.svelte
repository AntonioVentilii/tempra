<script lang="ts">
	import { REPORT_SECTION } from '#lib/constants/legal.constants.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		/** The class of each link. */
		class?: ClassValue;
	}

	let { class: className }: Props = $props();

	const LINKS: { href: string; tid: string; label: I18nKey }[] = [
		{ href: '/privacy', tid: 'footer-privacy', label: 'footer.privacy' },
		{ href: '/terms', tid: 'footer-terms', label: 'footer.terms' },
		{ href: `/terms#${REPORT_SECTION}`, tid: 'footer-report', label: 'footer.report' }
	];
</script>

{#each LINKS as link (link.href)}
	<a href={link.href} class={className} data-tid={link.tid}>
		{t({ locale: $localeStore, key: link.label })}
	</a>
{/each}
