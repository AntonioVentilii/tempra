import type { Locale } from '#lib/constants/locale.constants.js';
import type { Profile, SignIn } from '#lib/types/account.js';
import type {
	InviteStep,
	SquadInvite,
	SquadMember,
	SquadPeople,
	SquadRole
} from '#lib/types/config.js';
import { t } from '#lib/utils/i18n.utils.js';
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
	requested
}: {
	invite: SquadInvite | undefined;
	signIn: SignIn;
	profile: Profile | undefined;
	read: { invite: boolean; profile: boolean };
	requested: boolean;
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

	return requested ? 'requested' : 'ready';
};
