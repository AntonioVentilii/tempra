<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { ACTIVE_LOOK, VIEWS } from '#lib/components/looks/index.js';
	import Toast from '#lib/components/ui/Toast.svelte';
	import { hapticsSupported } from '#lib/services/haptics.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	const { header: Header, footer: Footer } = VIEWS.screens;

	const isActive = (href: string) => page.url.pathname.startsWith(href);

	const tabs = $derived(
		[
			{ href: '/athlete', label: t({ locale: $localeStore, key: 'nav.athlete' }) },
			{ href: '/coach', label: t({ locale: $localeStore, key: 'nav.coach' }) }
		].map((tab) => ({ ...tab, active: isActive(tab.href) }))
	);

	// Screen readers and the browser's own hyphenation follow the chosen language.
	$effect(() => {
		document.documentElement.lang = $localeStore;
	});

	// The look's tokens hang off this attribute (src/app.css). app.html already carries the default.
	$effect(() => {
		document.documentElement.dataset.look = ACTIVE_LOOK;
	});
</script>

<svelte:head>
	<title>{t({ locale: $localeStore, key: 'app.name' })}</title>
</svelte:head>

<div class="mx-auto flex min-h-full max-w-3xl flex-col gap-4 py-4">
	<Header {tabs} />

	<main class="flex flex-1 flex-col gap-3">
		{@render children()}
	</main>

	<Footer hapticsSupported={hapticsSupported()} version={__APP_VERSION__} />
</div>

<Toast />
