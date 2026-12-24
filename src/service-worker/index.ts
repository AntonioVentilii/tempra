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
			.then((cache) => cache.addAll(ASSETS))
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

			// Build assets, static files and the app's pages: cache first, they never change under one
			// version, and a new version brings its own worker and cache.
			if (ASSETS.includes(url.pathname)) {
				const cached = await cache.match(url.pathname);

				if (cached) {
					return cached;
				}
			}

			// Anything else, such as an address the app does not list: network first, then the copy of an
			// earlier visit.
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
