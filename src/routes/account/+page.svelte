<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { ACCOUNT_VIEWS } from '#lib/components/looks/account.js';
	import {
		completeProviderReturn,
		deleteMyAccount,
		getMyConnections,
		getMyProfile,
		linkProvider,
		saveProfile,
		sendEmailCode,
		signInWith,
		signOut,
		unlinkProvider,
		verifyEmailCode
	} from '#lib/services/account.service.js';
	import {
		clearReturnTo,
		providersStore,
		returnToStore,
		signInStore
	} from '#lib/stores/account.store.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import { forgetQueuedOf } from '#lib/stores/outbox.store.js';
	import { toast } from '#lib/stores/toast.store.js';
	import type {
		Connection,
		Connections,
		Profile,
		ProfileEdits,
		SignInProvider
	} from '#lib/types/account.js';
	import {
		isValidHandle,
		normaliseHandle,
		providerReturnError,
		signedInUserId
	} from '#lib/utils/account.utils.js';
	import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import { untilRead } from '#lib/utils/retry.utils.js';
	import { onMount, tick, untrack } from 'svelte';
	import CoachPanel from './CoachPanel.svelte';

	const {
		signIn: SignInView,
		emailCode: EmailCodeView,
		profile: ProfileView
	} = $derived(ACCOUNT_VIEWS);

	// The address a code was sent to, until the person signs in or starts again.
	let codeSentTo = $state<string | undefined>(undefined);
	// Who is signed in, and their profile once it is loaded: a late answer for someone else is dropped.
	let userId = $state<string | undefined>(undefined);
	let profile = $state<Profile | undefined>(undefined);
	let profileLoaded = $state(false);
	let connections = $state<Connections | undefined>(undefined);
	let busy = $state(false);
	let error = $state<string | undefined>(undefined);

	// One action at a time; a failure shows the message of its kind.
	const run = async (
		action: () => Promise<void>,
		failure: I18nKey | ((message: string) => I18nKey)
	) => {
		busy = true;
		error = undefined;

		try {
			await action();
		} catch (e) {
			const message = e instanceof Error ? e.message : '';
			error = t({
				locale: $localeStore,
				key: typeof failure === 'function' ? failure(message) : failure
			});
		} finally {
			busy = false;
		}
	};

	// The providers tied to who is signed in, read again after each change to them.
	const loadConnections = async () => {
		const id = userId;
		const loaded = await getMyConnections();

		if (id === userId) {
			connections = loaded;
		}
	};

	// Stops the read under way; nothing to stop once the page, or who was signed in, is gone.
	let stopReading: (() => void) | undefined;

	const readConnections = (onFailure?: () => void) => {
		stopReading?.();
		stopReading = untilRead({ read: loadConnections, onFailure });
	};

	// After a change that worked: a read that fails then is tried again in silence, never told as the
	// failure of the change.
	const reloadConnections = async () => {
		try {
			await loadConnections();
		} catch {
			// Gone meanwhile: nobody would stop the reads then.
			if (nonNullish(stopReading)) {
				readConnections();
			}
		}
	};

	const sayFailed = () => toast(t({ locale: $localeStore, key: 'account.error.generic' }));

	const readProfile = async () => {
		const id = userId;
		const loaded = await getMyProfile();

		if (id === userId) {
			profile = loaded;
			profileLoaded = true;
		}
	};

	// A new person signed in: their profile and providers; nobody: none. Read on its own, not as an
	// action: it keeps what a provider's return just said, and a profile that could not be read is
	// never drawn as an empty form, which saving would write over the one there is.
	$effect(() => {
		const id = signedInUserId($signInStore);
		userId = id;
		profile = undefined;
		profileLoaded = false;
		connections = undefined;

		if (isNullish(id)) {
			return;
		}

		codeSentTo = undefined;
		// Untracked: both read `userId`, written here, and the effect would run them twice.
		const stopProfile = untrack(() => {
			readConnections(sayFailed);

			return untilRead({ read: readProfile, onFailure: sayFailed });
		});

		return () => {
			stopProfile();
			stopReading?.();
			stopReading = undefined;
		};
	});

	// Someone who left a page to sign in or choose a name goes back to it once both are done.
	$effect(() => {
		const path = $returnToStore;

		if (nonNullish(profile) && nonNullish(path)) {
			clearReturnTo();
			void goto(path);
		}
	});

	// Back from a provider, to sign in or to tie it: `?code=…` is traded for the session (and the
	// providers read again, a tie keeps the same person), `?error=…` (refused, cancelled, tied to
	// another account) is said; either then leaves the address.
	onMount(() => {
		const params = page.url.searchParams;
		const code = params.get('code');

		if (params.has('error')) {
			error = t({ locale: $localeStore, key: providerReturnError(params.get('error_code')) });
		} else if (nonNullish(code)) {
			void run(async () => {
				await completeProviderReturn({ code });

				if (nonNullish(userId)) {
					await reloadConnections();
				}
			}, 'account.error.provider');
		}

		if (params.has('error') || nonNullish(code)) {
			void tick().then(() => replaceState(page.url.pathname, {}));
		}
	});

	const sendCode = (typed: string) => {
		const email = typed.trim();
		void run(async () => {
			await sendEmailCode({ email });
			codeSentTo = email;
		}, 'account.error.send');
	};

	const verifyCode = (code: string) =>
		void run(
			() => verifyEmailCode({ email: codeSentTo ?? '', code: code.trim() }),
			'account.error.code'
		);

	const provider = (name: SignInProvider) =>
		void run(() => signInWith({ provider: name }), 'account.error.provider');

	// In the apps the tie is made here, so the providers are read again; on the web the page is
	// already leaving for the provider's.
	const link = (name: SignInProvider) =>
		void run(async () => {
			await linkProvider({ provider: name });
			await reloadConnections();
		}, providerReturnError);

	const unlink = (connection: Connection) =>
		void run(async () => {
			await unlinkProvider(connection);
			await reloadConnections();
		}, 'account.error.generic');

	const save = (edits: ProfileEdits) => {
		const saved: Profile = {
			handle: normaliseHandle(edits.handle),
			displayName: edits.displayName.trim() || undefined,
			birthYear: profile?.birthYear
		};

		if (!isValidHandle(saved.handle)) {
			error = t({ locale: $localeStore, key: 'account.error.handle.invalid' });

			return;
		}

		void run(
			async () => {
				const id = userId;
				await saveProfile(saved);

				// Signed out, or someone else, before the answer: nothing to show them.
				if (id !== userId) {
					return;
				}

				profile = saved;
				toast(t({ locale: $localeStore, key: 'account.saved' }));
			},
			(message) =>
				message.includes('handle taken') ? 'account.error.handle.taken' : 'account.error.generic'
		);
	};

	// For good, so the browser's own confirm guards it, as for a squad. Signed out once it is done,
	// and the blocks it played that wait on this device go with it.
	const deleteAccount = () => {
		if (!window.confirm(t({ locale: $localeStore, key: 'account.delete.confirm' }))) {
			return;
		}

		const account = signedInUserId($signInStore);

		void run(async () => {
			await deleteMyAccount();

			if (nonNullish(account)) {
				forgetQueuedOf(account);
			}

			toast(t({ locale: $localeStore, key: 'account.deleted' }));
		}, 'account.error.generic');
	};
</script>

<svelte:head>
	<title>
		{t({ locale: $localeStore, key: 'account.title' })} · {t({
			locale: $localeStore,
			key: 'app.name'
		})}
	</title>
</svelte:head>

{#if $signInStore.status === 'signed-in' && profileLoaded}
	<ProfileView
		email={$signInStore.email}
		{profile}
		{busy}
		{error}
		providers={$providersStore}
		{connections}
		onSave={save}
		onLink={link}
		onUnlink={unlink}
		onSignOut={() => void run(signOut, 'account.error.generic')}
		onDelete={deleteAccount}
	/>
	{#if nonNullish(profile)}
		<CoachPanel />
	{/if}
{:else if $signInStore.status === 'signed-out' && nonNullish(codeSentTo)}
	<EmailCodeView
		email={codeSentTo}
		{busy}
		{error}
		onVerifyCode={verifyCode}
		onRestart={() => {
			codeSentTo = undefined;
			error = undefined;
		}}
	/>
{:else if $signInStore.status === 'signed-out'}
	<SignInView
		{busy}
		{error}
		providers={$providersStore}
		onSendCode={sendCode}
		onProvider={provider}
	/>
{/if}
