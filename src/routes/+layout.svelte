<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { SHELL_VIEWS } from '#lib/components/looks/shell.js';
	import Toast from '#lib/components/ui/Toast.svelte';
	import { INVITE_PATH } from '#lib/constants/config.constants.js';
	import { ACCOUNTS_LEGAL } from '#lib/constants/legal.constants.js';
	import { startAnalytics } from '#lib/services/analytics.service.js';
	import { hapticsSupported } from '#lib/services/haptics.service.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { answerLookOffer, lookOfferStore, lookStore, setLook } from '#lib/stores/look.store.js';
	import { entryOf } from '#lib/utils/analytics.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { nonNullish } from '#lib/utils/nullish.utils.js';
	import { onMount, type Snippet } from 'svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	const { shell: Shell, lookOffer: LookOffer } = $derived(SHELL_VIEWS);

	// `shown: false` keeps a page out of the menu; it still opens by its address.
	const NAV: { href: string; label: I18nKey; shown?: boolean }[] = [
		{ href: '/athlete', label: 'nav.athlete' },
		{ href: '/coach', label: 'nav.coach' },
		{ href: '/account', label: 'nav.account', shown: ACCOUNTS_LEGAL.inMenu }
	];

	// Here and not in each page: a title of its own stays on the tab once its page is left.
	const TITLES: Partial<Record<string, I18nKey>> = {
		'/account': 'account.title',
		[INVITE_PATH]: 'invite.title',
		'/privacy': 'privacy.title',
		'/terms': 'terms.title'
	};
	const title = $derived.by(() => {
		const app = t({ locale: $localeStore, key: 'app.name' });
		const own = TITLES[page.route.id ?? ''];

		return nonNullish(own) ? `${t({ locale: $localeStore, key: own })} · ${app}` : app;
	});

	const tabs = $derived(
		NAV.filter(({ shown = true }) => shown).map(({ href, label }) => ({
			href,
			label: t({ locale: $localeStore, key: label }),
			active: page.url.pathname.startsWith(href)
		}))
	);

	onMount(() => startAnalytics({ entry: entryOf(page.url.pathname) }));

	// Screen readers and the browser's own hyphenation follow the chosen language.
	$effect(() => {
		document.documentElement.lang = $localeStore;
	});

	// The look's tokens hang off this attribute (src/app.css). app.html already carries the default.
	$effect(() => {
		document.documentElement.dataset.look = $lookStore;
	});
</script>

<svelte:head>
	<title>{title}</title>
</svelte:head>

<Shell
	{tabs}
	hapticsSupported={hapticsSupported()}
	version={__APP_VERSION__}
	look={$lookStore}
	onLook={(to) => setLook({ to, source: 'settings' })}
>
	{@render children()}
</Shell>

{#if $lookOfferStore}
	<LookOffer current={$lookStore} onAnswer={answerLookOffer} />
{/if}

<Toast />
