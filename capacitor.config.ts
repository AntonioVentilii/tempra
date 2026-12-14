import type { CapacitorConfig } from '@capacitor/cli';

// Same static export as the website, wrapped for Android and iOS. The app id
// can still change until the first store submission; after that it is fixed.

// The default look's ground (`--bg` of Essenziale in src/app.css), behind the web view, the
// splash and the status bar, so the app opens on the same chalk it then draws.
const GROUND = '#f3f2ee';

const config: CapacitorConfig = {
	appId: 'dev.ventilii.tempra',
	appName: 'Tempra',
	webDir: 'build',
	backgroundColor: GROUND,
	android: {
		allowMixedContent: false
	},
	ios: {
		contentInset: 'automatic'
	},
	plugins: {
		SplashScreen: {
			launchShowDuration: 0,
			backgroundColor: GROUND
		},
		StatusBar: {
			// LIGHT is dark text, for a light ground.
			style: 'LIGHT',
			backgroundColor: GROUND
		}
	}
};

export default config;
