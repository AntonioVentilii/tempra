/** The sign-in services offered beside the e-mail code, in the order they are shown. */
export const SIGN_IN_PROVIDERS = ['apple', 'google'] as const;

export type SignInProvider = (typeof SIGN_IN_PROVIDERS)[number];

/**
 * The providers the apps sign in with through the phone's own sign-in, which hands over an ID token:
 * a provider's page cannot work inside an app (Google refuses web views, and the app's address is no
 * allowed return).
 */
export const NATIVE_SIGN_IN_PROVIDERS = ['google'] as const satisfies readonly SignInProvider[];

export type NativeSignInProvider = (typeof NATIVE_SIGN_IN_PROVIDERS)[number];

/** Which providers the project has switched on; one that is off is shown as coming soon. */
export type ProviderAvailability = Readonly<Record<SignInProvider, boolean>>;

/** Whether a provider can be used: switched on, coming soon, or not known yet (being read). */
export type ProviderState = 'on' | 'soon' | 'unknown';

/** A provider tied to the signed-in account: the identity to untie, and the address it signs in as. */
export interface Connection {
	provider: SignInProvider;
	identityId: string;
	email: string | undefined;
}

/** The providers tied to the signed-in account; the e-mail code always works beside them. */
export interface Connections {
	linked: Connection[];
	/** Whether one can be untied: Supabase keeps at least one way in. */
	canUnlink: boolean;
}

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
