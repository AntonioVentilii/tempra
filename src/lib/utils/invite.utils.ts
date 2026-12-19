import type { Locale } from '#lib/constants/locale.constants.js';
import type { Profile, SignIn } from '#lib/types/account.js';
import type {
	HandleInviteOutcome,
	InviteStep,
	SquadInvite,
	SquadMember,
	SquadPeople,
	SquadRole
} from '#lib/types/config.js';
import { t, type I18nKey } from '#lib/utils/i18n.utils.js';
import { isNullish } from '#lib/utils/nullish.utils.js';
import { invitePath } from '#lib/utils/paths.utils.js';

/** The whole address of each live link, from the site's origin. */
export const inviteLinks = ({
	origin,
	invites
}: {
	origin: string;
	invites: SquadPeople['invites'];
}): Partial<Record<SquadRole, string>> =>
	Object.fromEntries(
		Object.entries(invites).map(([role, token]) => [role, `${origin}${invitePath(token)}`])
	);

/** How a member or a request is called: the profile's name, or a word for none. */
export const memberName = ({
	name,
	locale
}: {
	name: SquadMember['name'];
	locale: Locale;
}): string => name ?? t({ locale, key: 'coach.members.unnamed' });

/** Where the person who opened a link stands; `read` says whether the invite and the profile are known yet. */
export const inviteStep = ({
	invite,
	signIn,
	profile,
	read,
	waiting
}: {
	invite: SquadInvite | undefined;
	signIn: SignIn;
	profile: Profile | undefined;
	read: { invite: boolean; profile: boolean };
	waiting: boolean;
}): InviteStep => {
	if (!read.invite || signIn.status === 'unknown') {
		return 'reading';
	}

	if (isNullish(invite)) {
		return 'gone';
	}

	if (signIn.status === 'signed-out') {
		return 'sign-in';
	}

	if (!read.profile) {
		return 'reading';
	}

	if (isNullish(profile)) {
		return 'profile';
	}

	return waiting ? 'waiting' : 'ready';
};

// What the coach is told after inviting by handle, by what the database did.
const HANDLE_INVITE_COPY: Readonly<Record<HandleInviteOutcome, I18nKey>> = {
	sent: 'coach.handle.sent',
	unknown: 'coach.handle.unknown',
	own: 'coach.handle.own',
	already: 'coach.handle.already'
};

/** What the coach is told after inviting someone by handle. */
export const handleInviteText = ({
	outcome,
	handle,
	locale
}: {
	outcome: HandleInviteOutcome;
	handle: string;
	locale: Locale;
}): string => t({ locale, key: HANDLE_INVITE_COPY[outcome], values: { handle } });

/**
 * The two answers about earlier results an athlete accepts a coach with, by a squad's link or an
 * invite by handle: the same weight, none chosen for them.
 */
export const HISTORY_ANSWERS: readonly {
	id: 'share' | 'fresh';
	share: boolean;
	label: I18nKey;
	detail: I18nKey;
}[] = [
	{ id: 'share', share: true, label: 'invite.join.share', detail: 'invite.join.share.detail' },
	{ id: 'fresh', share: false, label: 'invite.join.fresh', detail: 'invite.join.fresh.detail' }
];
