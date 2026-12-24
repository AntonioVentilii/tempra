<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { ACCOUNT_VIEWS } from '#lib/components/looks/account.js';
	import { INVITE_PARAM } from '#lib/constants/config.constants.js';
	import { getMyProfile } from '#lib/services/account.service.js';
	import { getInvite, joinByInvite } from '#lib/services/squad.service.js';
	import { setReturnTo, signInStore } from '#lib/stores/account.store.js';
	import { openMySquad } from '#lib/stores/coach.store.js';
	import { enterSquad } from '#lib/stores/squad.store.js';
	import { localeStore } from '#lib/stores/locale.store.js';
	import type { Profile } from '#lib/types/account.js';
	import type { SquadInvite } from '#lib/types/config.js';
	import { profileName, signedInUserId } from '#lib/utils/account.utils.js';
	import { t } from '#lib/utils/i18n.utils.js';
	import { inviteStep } from '#lib/utils/invite.utils.js';
	import { invitePath } from '#lib/utils/paths.utils.js';
	import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';
	import { untilRead } from '#lib/utils/retry.utils.js';
	import { onMount } from 'svelte';

	const { invite: InviteView } = $derived(ACCOUNT_VIEWS);

	const token = page.url.searchParams.get(INVITE_PARAM) ?? '';
	let invite = $state<SquadInvite | undefined>(undefined);
	let profile = $state<Profile | undefined>(undefined);
	let inviteRead = $state(false);
	let profileRead = $state(false);
	let waiting = $state(false);
	let busy = $state(false);
	let error = $state<string | undefined>(undefined);

	const account = $derived(signedInUserId($signInStore));
	const step = $derived(
		inviteStep({
			invite,
			signIn: $signInStore,
			profile,
			read: { invite: inviteRead, profile: profileRead },
			waiting
		})
	);

	const fail = () => (error = t({ locale: $localeStore, key: 'account.error.generic' }));

	// One of the two reads worked: what the other failed to read is still said.
	const settle = () => {
		if (step !== 'reading') {
			error = undefined;
		}
	};

	// What the link opens, for anyone who holds it; an unknown token opens nothing. A failed read
	// says so and nothing else: offline, a link that works must not look gone.
	onMount(() =>
		untilRead({
			read: async () => {
				invite = await getInvite({ token });
				inviteRead = true;
				settle();
			},
			onFailure: fail
		})
	);

	// The name the squad will see, read for whoever is signed in; a late answer for someone else is
	// dropped, and a failed read never asks for a name the person may already have.
	$effect(() => {
		const id = account;
		profile = undefined;
		profileRead = false;

		if (isNullish(id)) {
			return;
		}

		return untilRead({
			read: async () => {
				const loaded = await getMyProfile();

				if (id === account) {
					profile = loaded;
					profileRead = true;
					settle();
				}
			},
			onFailure: fail
		});
	});

	// The account page signs the person in or takes their name, then sends them back to this link.
	const toAccount = () => {
		setReturnTo(invitePath(token));
		void goto('/account');
	};

	// An athlete's answer about earlier results goes with the accept; a coach's link asks nothing.
	const join = async (sharesHistory?: boolean) => {
		busy = true;
		error = undefined;

		try {
			const answer = await joinByInvite({ token, sharesHistory });

			if (answer.status === 'waiting') {
				waiting = true;

				return;
			}

			// An athlete goes straight into the squad under the name the coaches see; a coach, to its panel.
			if (answer.role === 'athlete' && nonNullish(profile)) {
				if (await enterSquad({ code: answer.code, name: profileName(profile) })) {
					await goto('/athlete');
				} else {
					fail();
				}

				return;
			}

			await goto(openMySquad({ squad: answer, account }));
		} catch {
			fail();
		} finally {
			busy = false;
		}
	};
</script>

<svelte:head>
	<title>
		{t({ locale: $localeStore, key: 'invite.title' })} · {t({
			locale: $localeStore,
			key: 'app.name'
		})}
	</title>
</svelte:head>

<InviteView
	{step}
	{invite}
	{busy}
	{error}
	onAccount={toAccount}
	onJoin={(sharesHistory) => void join(sharesHistory)}
/>
