import { coachArgs } from '#lib/services/squad.service.js';
import { rpcData } from '#lib/services/supabase.service.js';
import type {
	CoachSession,
	HandleInviteOutcome,
	InviteReply,
	MyAthletes,
	MyCoach,
	MyInvite
} from '#lib/types/config.js';
import { shownQuestion } from '#lib/utils/account.utils.js';
import { isNullish, nonNullish } from '#lib/utils/nullish.utils.js';

// Who invites by handle: a squad's coach by its session, or the signed-in coach with no squad.
const inviterArgs = (session: CoachSession | undefined) =>
	isNullish(session) ? { p_code: null, p_coach_key: null } : coachArgs(session);

/** The signed-in athlete's coach, and the one they wait for if any: none, one or both. */
export const listMyCoach = async (): Promise<MyCoach[]> =>
	(await rpcData<MyCoach[] | null>('my_coach')) ?? [];

/** The athlete's answer about earlier results, changed from their profile. */
export const shareHistory = ({ share }: { share: boolean }): Promise<void> =>
	rpcData('share_history', { p_share: share, p_shown: shownQuestion('account.coach.history') });

/** The athlete leaves their coach; a wait for another stays. */
export const leaveCoach = (): Promise<void> => rpcData('leave_coach');

/** The athlete stops waiting for a coach's seat; the coach they have stays. */
export const stopWaiting = (): Promise<void> => rpcData('stop_waiting');

/** Invites one person by handle, into the session's squad or, with none, as an avulso athlete. */
export const inviteByHandle = ({
	session,
	handle
}: {
	session?: CoachSession;
	handle: string;
}): Promise<HandleInviteOutcome> =>
	rpcData('invite_by_handle', { ...inviterArgs(session), p_handle: handle });

/** Takes back an invite by handle not answered yet. */
export const cancelHandleInvite = ({
	session,
	userId
}: {
	session?: CoachSession;
	userId: string;
}): Promise<void> => rpcData('cancel_handle_invite', { ...inviterArgs(session), p_user: userId });

/** The invites by handle waiting for the signed-in athlete. */
export const listMyInvites = async (): Promise<MyInvite[]> =>
	(await rpcData<MyInvite[] | null>('my_invites')) ?? [];

/**
 * The athlete accepts an invite with their answer about earlier results (in, or waiting for a seat),
 * or declines it.
 */
export const answerInvite = async ({
	id,
	sharesHistory
}: {
	id: string;
	/** The answer to accept with; none declines. */
	sharesHistory?: boolean;
}): Promise<InviteReply> =>
	rpcData('answer_invite', {
		p_invite: id,
		p_accept: nonNullish(sharesHistory),
		p_shares_history: sharesHistory ?? null,
		p_shown: shownQuestion('invite.history')
	});

/** The signed-in coach's people outside any squad. */
export const getMyAthletes = (): Promise<MyAthletes> => rpcData('my_athletes');

interface PersonParams {
	userId: string;
}

/** Lets an athlete waiting outside any squad in; refused while the coach is full. */
export const admitWaiting = ({ userId }: PersonParams): Promise<void> =>
	rpcData('admit_waiting', { p_user: userId });

export const declineWaiting = ({ userId }: PersonParams): Promise<void> =>
	rpcData('decline_waiting', { p_user: userId });

/** Ends the coach's link with an athlete outside any squad; their results stay theirs. */
export const removeAvulso = ({ userId }: PersonParams): Promise<void> =>
	rpcData('remove_avulso', { p_user: userId });
