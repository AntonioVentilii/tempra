/** The sign-in services offered beside the e-mail code, in the order they are shown. */
export const SIGN_IN_PROVIDERS = ['apple', 'google'] as const;

export type SignInProvider = (typeof SIGN_IN_PROVIDERS)[number];

/** Who is signed in on this device: not known yet (the session is being read), nobody, or a person. */
export type SignIn =
	| { status: 'unknown' }
	| { status: 'signed-out' }
	| { status: 'signed-in'; userId: string; email: string | undefined };

/** What a person shows and tells about themselves. */
export interface Profile {
	handle: string;
	displayName: string | undefined;
	birthYear: number | undefined;
}

/** A profile as `my_profile` returns it. */
export interface ProfileRow {
	handle: string;
	display_name: string | null;
	birth_year: number | null;
}

/** What the person edits of their profile on the account page. */
export type ProfileEdits = Pick<Profile, 'handle'> & { displayName: string };
