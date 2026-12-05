const LIB_ROOT = new URL('../../src/lib/', import.meta.url);

// `#lib/x.js` points at a `.ts` source: Node's own subpath resolution would look for the `.js`.
export const resolve = (specifier, context, next) => {
	if (specifier.startsWith('#lib/') && specifier.endsWith('.js')) {
		return next(
			new URL(`${specifier.slice('#lib/'.length, -'.js'.length)}.ts`, LIB_ROOT).href,
			context
		);
	}

	return next(specifier, context);
};
