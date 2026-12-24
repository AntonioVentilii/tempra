import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';
import { compileModule } from 'svelte/compiler';

const LIB_ROOT = new URL('../../src/lib/', import.meta.url);
const RUNES_MODULE = '.svelte.ts';

// `#lib/x.js` points at a `.ts` source: Node's own subpath resolution would look for the `.js`.
/** @type {import('node:module').ResolveHook} */
export const resolve = (specifier, context, next) => {
	if (specifier.startsWith('#lib/') && specifier.endsWith('.js')) {
		return next(
			new URL(`${specifier.slice('#lib/'.length, -'.js'.length)}.ts`, LIB_ROOT).href,
			context
		);
	}

	return next(specifier, context);
};

// A `.svelte.ts` module (a game model) uses runes: Svelte compiles it, as Vite does in the app.
/** @type {import('node:module').LoadHook} */
export const load = async (url, context, next) => {
	if (!url.endsWith(RUNES_MODULE)) {
		return next(url, context);
	}

	const source = stripTypeScriptTypes(await readFile(new URL(url), 'utf8'));
	const { js } = compileModule(source, { filename: fileURLToPath(url), generate: 'client' });

	return { format: 'module', source: js.code, shortCircuit: true };
};
