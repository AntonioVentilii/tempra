import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from '#lib/constants/account.constants.js';

// Loaded when someone asks, not with the pages: it reads localStorage as it loads, and a browser
// that blocks storage would then open none of them.
const plugin = () => import('@capgo/capacitor-social-login');

// Once per app run, the first time someone asks.
let ready: Promise<void> | undefined;

const initialize = () =>
	(ready ??= plugin()
		.then(({ SocialLogin }) =>
			SocialLogin.initialize({
				google: {
					webClientId: GOOGLE_WEB_CLIENT_ID,
					iOSClientId: GOOGLE_IOS_CLIENT_ID,
					iOSServerClientId: GOOGLE_WEB_CLIENT_ID,
					mode: 'online',
					// Only the ID token is needed: Android's extra authorization step for an access token can
					// hang on Capacitor's stock activity.
					skipAuthOnlyAuthorizationAfterSignIn: true
				}
			})
		)
		.catch((error: unknown) => {
			ready = undefined;
			throw error;
		}));

/**
 * The apps only: asks the phone's own Google sign-in for an ID token that carries `nonce` (the
 * hashed one: Supabase hashes the raw one and compares).
 */
export const googleIdToken = async ({ nonce }: { nonce: string }): Promise<string> => {
	await initialize();
	const { SocialLogin } = await plugin();
	const { result } = await SocialLogin.login({ provider: 'google', options: { nonce } });

	if (result.responseType !== 'online' || !result.idToken) {
		throw new Error('Google gave no ID token');
	}

	return result.idToken;
};
