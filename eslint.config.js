import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

// Import boundaries: every layer of src/lib may import only the layers below it
// (docs/ai/structure.md). In flat config a file-specific no-restricted-imports
// replaces the global one, so each block spreads the shared relative-path ban.
/** @typedef {{ regex: string, message: string }} ImportPattern */

/** @type {ImportPattern} */
const NO_RELATIVE_ACROSS_FOLDERS = {
	regex: '^\\.\\./',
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
	{
		regex: '^#lib/stores/(?!(locale|haptics)\\.store\\.js$)',
		message:
			'A view reads locale.store (the footer also sets locale and vibration); the route owns every other store. See docs/ai/structure.md.'
	}
];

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
			'no-restricted-syntax': [
				'error',
				{
					selector:
						"BinaryExpression[operator=/^[!=]==?$/]:matches([left.type='Identifier'][left.name='undefined'], [left.type='Literal'][left.raw='null'], [right.type='Identifier'][right.name='undefined'], [right.type='Literal'][right.raw='null'])",
					message: 'Use isNullish() / nonNullish() from #lib/utils/nullish.utils.js.'
				},
				{
					selector:
						"TSAsExpression[expression.type='TSAsExpression'][expression.typeAnnotation.type='TSUnknownKeyword']",
					message: 'No `as unknown as`: type the value (code standard, rule 6).'
				}
			],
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
		files: ['src/lib/types/**'],
		rules: restrictImports(
			layer(['constants', 'utils', 'services', 'stores', 'components'], 'Types import only types.')
		)
	},
	{
		files: ['src/lib/constants/**'],
		rules: restrictImports(
			layer(['utils', 'services', 'stores', 'components'], 'Constants import only types.')
		)
	},
	{
		files: ['src/lib/utils/**'],
		rules: restrictImports(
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
		rules: restrictImports(layer(['components'], 'Stores never import a component.'))
	},
	{
		files: ['src/lib/components/ui/**'],
		rules: restrictImports(
			layer(['services', 'components'], 'ui/ components import no other component and no service.')
		)
	},
	{
		files: ['src/lib/components/session/**'],
		rules: restrictImports(VIEWS_THROUGH_REGISTRY, {
			regex: '^#lib/components/(?!looks/)',
			message: 'The runner draws only through the looks registries. See docs/ai/structure.md.'
		})
	},
	{
		// The views and the surface registries. index.ts is not a view: it reads the look store.
		files: ['src/lib/components/looks/**'],
		ignores: ['src/lib/components/looks/index.ts'],
		rules: restrictImports(...VIEW_IMPORTS)
	},
	{
		// The pieces every look shares belong to none: they never reach one look's own files.
		files: ['src/lib/components/looks/common/**'],
		rules: restrictImports(...VIEW_IMPORTS, {
			regex: '^#lib/components/looks/(?!common/|game-parts\\.js$)',
			message:
				"A shared piece imports only ui/, other shared pieces and game-parts, never one look's files. See docs/ai/structure.md."
		})
	},
	{
		files: ['src/routes/**'],
		rules: restrictImports(VIEWS_THROUGH_REGISTRY)
	},
	{
		// The global stylesheet lives outside src/lib; this is the one file that imports it.
		files: ['src/routes/+layout.svelte'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{ ...NO_RELATIVE_ACROSS_FOLDERS, regex: '^\\.\\./(?!app\\.css$)' },
						VIEWS_THROUGH_REGISTRY
					]
				}
			]
		}
	},
	{
		// Game models: views depend on them, never the other way round.
		files: ['src/lib/components/games/**'],
		rules: restrictImports(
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
