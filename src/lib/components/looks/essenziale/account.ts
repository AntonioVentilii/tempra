import AccountCoach from '#lib/components/looks/essenziale/AccountCoach.svelte';
import AccountCode from '#lib/components/looks/essenziale/AccountCode.svelte';
import AccountInvites from '#lib/components/looks/essenziale/AccountInvites.svelte';
import AccountProfile from '#lib/components/looks/essenziale/AccountProfile.svelte';
import AccountSignIn from '#lib/components/looks/essenziale/AccountSignIn.svelte';
import Invite from '#lib/components/looks/essenziale/Invite.svelte';
import type { AccountViews } from '#lib/types/look.js';

/** Essenziale's views of the account (sign in, the e-mail code, the profile, the coach, the invites, a squad's link). */
export const ESSENZIALE_ACCOUNT_VIEWS: AccountViews = {
	signIn: AccountSignIn,
	emailCode: AccountCode,
	profile: AccountProfile,
	coach: AccountCoach,
	invites: AccountInvites,
	invite: Invite
};
