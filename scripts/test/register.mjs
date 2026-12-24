// Lets `node --test` import source files through the `#lib/...` subpath
// imports with the `.js` extension the bundler maps to `.ts`, so specs and app code share one import style.
import { register } from 'node:module';

// The specs that read a day or an hour expect the same one on every machine.
process.env.TZ = 'Europe/Rome';

register('./lib-resolver.mjs', import.meta.url);
