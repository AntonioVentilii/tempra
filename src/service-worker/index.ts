/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

// Offline shell: the app, its assets and the prerendered pages are cached at
// install, so an athlete on a track with no signal still opens Tempra and
// plays with the last config the device saw. API calls are never cached here;
// squad config and results live in localStorage via the stores.
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';

const sw = self as unknown as ServiceWorkerGlobalScope;

const CACHE = `tempra-${version}`;
// Manifest paths are relative to the base path, which is the domain root here.
// GitHub Pages does not serve dotfiles (`.nojekyll` answers 404), and one failed
// request makes `cache.addAll` reject, so the worker would never install.
const ASSETS = [...immutable, ...assets, ...prerendered]
	.map(({ path }) => `/${path}`)
	.filter((path) => !path.includes('/.'));

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) =>
				// Past the browser's own cache, which may hold a page for ten minutes: one of the version
				// before would ask for files that are nowhere any more, and stay broken until the next deploy.
				cache.addAll(ASSETS.map((path) => new Request(path, { cache: 'reload' })))
			)
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
			.then(() => sw.clients.claim())
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;

	if (request.method !== 'GET') {
		return;
	}

	const url = new URL(request.url);

	if (url.origin !== sw.location.origin) {
		return;
	}

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);

			// Hashed build assets and static files: cache first, they never change under one version.
			if (ASSETS.includes(url.pathname)) {
				const cached = await cache.match(url.pathname);

				if (cached) {
					return cached;
				}
			}

			// Pages: network first so a fresh deploy wins, cache (then the shell) when offline.
			try {
				const response = await fetch(request);

				if (response.ok && request.mode === 'navigate') {
					void cache.put(request, response.clone());
				}

				return response;
			} catch {
				const cached = (await cache.match(request)) ?? (await cache.match('/404.html'));

				if (cached) {
					return cached;
				}

				throw new Error('offline and not cached');
			}
		})()
	);
});
