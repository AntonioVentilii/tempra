import { INVITE_PARAM, INVITE_PATH } from '#lib/constants/config.constants.js';
import type { Profile, SignIn } from '#lib/types/account.js';
import type {
	InviteStep,
	SquadInvite,
	SquadMember,
	SquadPeople,
	SquadRole
} from '#lib/types/config.js';
import { isNullish } from '#lib/utils/nullish.utils.js';

/** The address of a squad's link, from the site's root. */
export const invitePath = (token: string): string =>
	`${INVITE_PATH}?${INVITE_PARAM}=${encodeURIComponent(token)}`;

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

/** How many seats the squad's athletes take. */
export const athletesIn = ({ members }: Pick<SquadPeople, 'members'>): number =>
	members.filter(({ role }) => role === 'athlete').length;

/** Whether one more athlete fits: a request can be let in only then. */
export const hasFreeSeat = (people: Pick<SquadPeople, 'members' | 'seats'>): boolean =>
	athletesIn(people) < people.seats;

/** Whether the coach looking can take this member out: an athlete, or a coach for the owner; never the owner. */
export const canRemove = ({
	member,
	people
}: {
	member: SquadMember;
	people: Pick<SquadPeople, 'owner'>;
}): boolean => !member.owner && (member.role === 'athlete' || people.owner);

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
