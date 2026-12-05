// Lets `node --test` import source files through the `#lib/...` subpath
// imports with the `.js` extension the bundler maps to `.ts`, so specs and app code share one import style.
import { register } from 'node:module';

register('./lib-resolver.mjs', import.meta.url);
