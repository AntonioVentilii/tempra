import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { readdirSync } from 'node:fs';
import ts from 'typescript-eslint';

// Import boundaries: every layer of src/lib may import only the layers below it
// (docs/ai/structure.md). In flat config a file-specific no-restricted-imports
// replaces the global one, so each block spreads the shared relative-path ban.
/** @typedef {{ regex: string, message: string }} ImportPattern */

/** @type {ImportPattern} */
const NO_RELATIVE_ACROSS_FOLDERS = {
	regex: '^(\\.\\./|\\./.*/)',
	message: 'Import through #lib/... (AGENTS.md section 4).'
};

/** @type {(forbidden: string[], why: string) => ImportPattern} */
const layer = (forbidden, why) => ({
	regex: `^#lib/(${forbidden.join('|')})(/|$)`,
	message: `${why} See docs/ai/structure.md.`
});

/** @type {ImportPattern} */
const VIEWS_THROUGH_REGISTRY = {
	regex: '^#lib/components/looks/[^/]+/',
	message:
		"Reach a look's views through the registry of their surface (#lib/components/looks/<surface>.js). See docs/ai/structure.md."
};

/** @type {(...patterns: ImportPattern[]) => import('eslint').Linter.RulesRecord} */
const restrictImports = (...patterns) => ({
	'no-restricted-imports': ['error', { patterns: [NO_RELATIVE_ACROSS_FOLDERS, ...patterns] }]
});

/** @type {ImportPattern} */
const PACKAGES_THROUGH_SERVICES = {
	regex: '^@(supabase|capacitor|capgo)/',
	message: 'Only services/ talk to Supabase or Capacitor. See docs/ai/structure.md.'
};

/**
 * Rules for the app outside `services/`, the only folder that reaches Supabase and Capacitor.
 * @type {(...patterns: ImportPattern[]) => import('eslint').Linter.RulesRecord}
 */
const restrictAppImports = (...patterns) => restrictImports(PACKAGES_THROUGH_SERVICES, ...patterns);

/** @type {(allowed: string[], why: string) => ImportPattern} */
const storesOtherThan = (allowed, why) => ({
	regex: `^#lib/stores/(?!(${allowed.join('|')})\\.store\\.js$)`,
	message: `${why} See docs/ai/structure.md.`
});

/** @type {(forbidden: string[], why: string) => ImportPattern} */
const componentsOf = (forbidden, why) => ({
	regex: `^#lib/components/(${forbidden.join('|')})(/|$)`,
	message: `${why} See docs/ai/structure.md.`
});

/**
 * What no view imports: it gets data and actions through its props.
 * @type {ImportPattern[]}
 */
const VIEW_IMPORTS = [
	layer(['services'], 'A view gets data and actions through its props.'),
	componentsOf(['session'], 'Views never import the runner that mounts them.'),
	storesOtherThan(
		['locale', 'haptics'],
		'A view reads locale.store (the footer also sets locale and vibration); the route owns every other store.'
	)
];

// Every look is a folder of views; `common` holds what they share.
const LOOK_FOLDERS = readdirSync(new URL('src/lib/components/looks/', import.meta.url), {
	withFileTypes: true
})
	.filter((entry) => entry.isDirectory() && entry.name !== 'common')
	.map((entry) => entry.name);

const NULLISH_BY_HAND = {
	selector:
		"BinaryExpression[operator=/^[!=]==?$/]:matches([left.type='Identifier'][left.name='undefined'], [left.type='Literal'][left.raw='null'], [right.type='Identifier'][right.name='undefined'], [right.type='Literal'][right.raw='null'])",
	message: 'Use isNullish() / nonNullish() from #lib/utils/nullish.utils.js.'
};
const DOUBLE_CAST = {
	selector:
		"TSAsExpression[expression.type='TSAsExpression'][expression.typeAnnotation.type='TSUnknownKeyword']",
	message: 'No `as unknown as`: type the value (code standard, rule 6).'
};

export default ts.config(
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	prettier,
	...svelte.configs.prettier,
	{
		linterOptions: { reportUnusedDisableDirectives: 'error' },
		languageOptions: {
			globals: { ...globals.browser, ...globals.node, __APP_VERSION__: 'readonly' }
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		rules: {
			// Links are plain hrefs: the site is static, served from the domain root.
			'svelte/no-navigation-without-resolve': 'off',
			'no-restricted-syntax': ['error', NULLISH_BY_HAND, DOUBLE_CAST],
			'@typescript-eslint/no-explicit-any': 'error',
			// Limits for new code. What already exceeds them is listed in
			// eslint-suppressions.json, which may only shrink (docs/ai/pr-and-ci.md).
			complexity: ['error', 10],
			'max-depth': ['error', 3],
			'max-params': ['error', 3],
			'max-nested-callbacks': ['error', 3],
			'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
			'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
			...restrictImports()
		}
	},
	{
		// Catalogs grow with every key; specs are long lists of cases.
		files: ['src/lib/constants/messages/**', 'src/tests/**', 'e2e/**'],
		rules: { 'max-lines': 'off', 'max-lines-per-function': 'off' }
	},
	{
		// The import rules below read static imports only: a dynamic one would slip past them.
		files: ['src/**'],
		ignores: ['src/lib/services/**'],
		rules: {
			'no-restricted-syntax': [
				'error',
				NULLISH_BY_HAND,
				DOUBLE_CAST,
				{
					selector: 'ImportExpression',
					message: 'Only services/ load a module on demand: the import boundaries cannot see it.'
				}
			]
		}
	},
	{
		// The two checks everything else uses are written here, with the comparison itself.
		files: ['src/lib/utils/nullish.utils.ts'],
		rules: { 'no-restricted-syntax': ['error', DOUBLE_CAST] }
	},
	{
		files: ['src/lib/types/**'],
		rules: restrictAppImports(
			layer(['constants', 'utils', 'services', 'stores', 'components'], 'Types import only types.')
		)
	},
	{
		files: ['src/lib/constants/**'],
		rules: restrictAppImports(
			layer(['utils', 'services', 'stores', 'components'], 'Constants import only types.')
		)
	},
	{
		files: ['src/lib/utils/**'],
		rules: restrictAppImports(
			layer(
				['services', 'stores', 'components'],
				'Utils stay pure: no services, stores or components.'
			)
		)
	},
	{
		files: ['src/lib/services/**'],
		rules: restrictImports(
			layer(['stores', 'components'], 'Services never import a store or a component.')
		)
	},
	{
		files: ['src/lib/stores/**'],
		rules: restrictAppImports(layer(['components'], 'Stores never import a component.'))
	},
	{
		files: ['src/lib/components/ui/**'],
		rules: restrictAppImports(
			layer(['services', 'components'], 'ui/ components import no other component and no service.'),
			{
				regex: '^\\./.*\\.svelte$',
				message: 'ui/ components import no other component. See docs/ai/structure.md.'
			},
			storesOtherThan(
				['locale', 'toast', 'haptics'],
				'ui/ pieces read only the stores of the device: language, toast, vibration.'
			)
		)
	},
	{
		files: ['src/lib/components/session/**'],
		rules: restrictAppImports(VIEWS_THROUGH_REGISTRY, {
			regex: '^#lib/components/(?!looks/)',
			message: 'The runner draws only through the looks registries. See docs/ai/structure.md.'
		})
	},
	{
		// Not a view: it follows the look on screen, and nothing else of the app's state.
		files: ['src/lib/components/looks/index.ts'],
		rules: restrictAppImports(
			layer(['services', 'components'], 'The registries only choose between views.'),
			storesOtherThan(['look'], 'The registries follow the look on screen and nothing else.')
		)
	},
	{
		// The views and the surface registries. index.ts is not a view: it reads the look store.
		files: ['src/lib/components/looks/**'],
		ignores: ['src/lib/components/looks/index.ts'],
		rules: restrictAppImports(...VIEW_IMPORTS)
	},
	...LOOK_FOLDERS.map((look) => ({
		files: [`src/lib/components/looks/${look}/**`],
		rules: restrictAppImports(...VIEW_IMPORTS, {
			regex: `^#lib/components/looks/(?!(${look}|common)/)`,
			message: "A look never imports another look's files. See docs/ai/structure.md."
		})
	})),
	...LOOK_FOLDERS.map((look) => ({
		// The game views read this file through the registry: reaching back to one would close a circle.
		files: [`src/lib/components/looks/${look}/game-parts.ts`],
		rules: restrictAppImports(...VIEW_IMPORTS, {
			regex: `^(\\./|#lib/components/(?!looks/${look}/games/(Stage|Zone|Pad)\\.svelte$))`,
			message:
				"A look's game-parts imports only its own stage and answer. See docs/ai/structure.md."
		})
	})),
	{
		// The pieces every look shares belong to none: they never reach one look's own files.
		files: ['src/lib/components/looks/common/**'],
		rules: restrictAppImports(...VIEW_IMPORTS, {
			regex: '^#lib/components/looks/(?!common/|game-parts\\.js$)',
			message:
				"A shared piece imports only ui/, other shared pieces and game-parts, never one look's files. See docs/ai/structure.md."
		})
	},
	{
		files: ['src/lib/components/looks/common/games/**'],
		rules: restrictAppImports(...VIEW_IMPORTS, {
			regex: '^(\\./|#lib/components/(?!games/|looks/game-parts\\.js$))',
			message:
				'A shared game view draws with the parts of the look on screen and nothing else. See docs/ai/structure.md.'
		})
	},
	{
		files: ['src/routes/**'],
		rules: restrictAppImports(VIEWS_THROUGH_REGISTRY)
	},
	{
		// It sits at the root, above the folder it configures, where #lib does not reach.
		files: ['playwright.config.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{ patterns: [{ ...NO_RELATIVE_ACROSS_FOLDERS, regex: '^\\.\\./' }] }
			]
		}
	},
	{
		// The global stylesheet lives outside src/lib; this is the one file that imports it.
		files: ['src/routes/+layout.svelte'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{ ...NO_RELATIVE_ACROSS_FOLDERS, regex: '^(\\.\\./(?!app\\.css$)|\\./.*/)' },
						PACKAGES_THROUGH_SERVICES,
						VIEWS_THROUGH_REGISTRY
					]
				}
			]
		}
	},
	{
		// Game models: views depend on them, never the other way round.
		files: ['src/lib/components/games/**'],
		rules: restrictAppImports(
			layer(
				['services', 'stores'],
				'A game model gets everything through GameProps; BlockRunner plays haptics.'
			),
			{
				regex: '^#lib/components/(?!games/)',
				message: 'A game model imports no view. See docs/ai/structure.md.'
			}
		)
	},
	{
		ignores: [
			'build/',
			'.svelte-kit/',
			'dist/',
			'node_modules/',
			'.claude/worktrees/',
			'android/',
			'ios/',
			'playwright-report/',
			'test-results/'
		]
	}
);
