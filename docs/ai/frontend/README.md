# Frontend

SvelteKit 3, Svelte 5 (runes), TypeScript, Tailwind 4, static adapter with `404.html` fallback, `ssr = false` (state lives in the browser). Kit options live in the `sveltekit({...})` call in `vite.config.ts`; there is no `svelte.config.js`.

Where files go and which way imports point: [`../structure.md`](../structure.md). Svelte 5, state, loop and service patterns: [`../patterns.md`](../patterns.md). Shared components, utils and CSS classes: [`../reusability.md`](../reusability.md). Tests: [`../testing.md`](../testing.md). This page keeps what is specific to the frontend.

## Looks

A look is how Tempra looks, never what it does. It is a folder of views, `src/lib/components/looks/<id>/`, plus its tokens under `[data-look='<id>']` in `src/app.css`, registered in one registry per surface; its id is in `LOOKS` (`src/lib/constants/looks.constants.ts`). The contract is `src/lib/types/look.ts`: every view a look may draw, grouped by surface (shell, pages, athlete, coach, games), with the data and actions each one gets. Each surface has its registry (`src/lib/components/looks/<surface>.ts`), so a route loads only its own views. `DEFAULT_LOOK` provides every view (TypeScript checks it); any other look provides only what it redraws, and `viewsOf` fills the rest from the default. Adding one: [`../workflows/add-a-look.md`](../workflows/add-a-look.md).

- **Logic stays out of views.** Routes and `BlockRunner` keep stores, services, realtime, the outbox, presence, clocks and validation, and hand views data and actions; a game's rules live in its model, and shared judgements in utils (`verdictOf`, `indexBand`, `toggleGame`). A view only draws what it gets, as categories it styles (a Go/No-Go `tone`, an index band), and calls its actions.
- **Activation.** `app.html` carries `data-look` on `<html>`, filled at prerender with `DEFAULT_LOOK` (`hooks.server.ts`), so the tokens apply before the app starts; the layout keeps the attribute on the active look, like `lang`. In stage 1 the active look is always the default.
- **Preview.** On the dev server only, `?look=<id>` on the first load shows that look until the next reload (`LOOK_PREVIEW_PARAM`). `dev` is false in every build, so the preview never reaches the site or the apps.
- **Stable hooks.** Every look keeps the `data-tid` attributes of the base look, `data-stim` on a game's stimulus, `data-answer` on every answer, `data-kpi-value` on a KPI's number, the same accessible names, and real buttons, links and labelled inputs. The e2e specs select only by these.
- **What belongs to the game.** The Stroop inks, in a shade for a dark ground (`hex`) and one for a light ground (`lightHex`), and their label colour (`STROOP_INKS`, `STROOP_LABEL_HEX`), the Flanker arrows (`FLANKER_ARROWS`, also the answers' accessible names) and every rule are the game's: a look draws with them and never changes them.
- **Shared pieces** with no look of their own (`TrialTimer`, `Distractors`, `Kpi`...) live in `src/lib/components/ui/` and draw from the tokens; a look never imports another look's files.

## The game contract

A game is a model plus one view per look. The model (`src/lib/components/games/<Game>.model.svelte.ts`) is a class built from `GameProps`:

```ts
interface GameProps {
	difficulty: Difficulty; // 1..5, fixed for the mount
	timePressure: boolean; // fail a trial at its deadline, and show the time left
	onTrial: (outcome: { correct: boolean; rt_ms: number | null }) => void;
}
```

- The model holds the trial state in `$state` fields, its timers, the deadline and the answer actions, and implements `GameModel`: `start()` runs it and returns the stop. Choice games extend `TrialLoop` (first answer or deadline wins, report, pause, next); Go/No-Go and Trail have their own cycle.
- The deadline lives in the model, never in what a view draws. `timerMs` is what a view may show as a bar (`undefined` without time pressure); `trialId` changes with every trial.
- A view takes `GameProps` and gets its model from `mountGame(<Game>Model, () => props)`, which starts it on mount and stops it on unmount. BlockRunner remounts the view per slot with `{#key}`, so every slot gets a fresh model. The rule shown under the game (`hint`) is the block view's, not the game view's.
- Read ladders with `ladder([l1, l2, l3, l4, l5], difficulty)`; keep the five values at the top of the model so the tuning is visible.
- Report `rt_ms` only for correct trials (mean RT is over correct answers).
- BlockRunner owns the slot clock and unmounts the game when the slot ends. A game never knows how long it runs.
- BlockRunner also plays the haptics from `onTrial`, so a game never touches `haptics.service`. Calls there are never awaited and never throw: a reaction time must not wait on feedback. The footer switch writes `haptics.store`, which pushes a plain flag into the service, so a trial never reads storage. `rt_ms: null` on a correct trial means a withhold, which stays silent, so keep reporting `rt_ms` for every correct tap.
- Registering a new game, step by step: [`../workflows/add-a-game.md`](../workflows/add-a-game.md).

## i18n

`t({ locale: $localeStore, key, values })` from `#lib/utils/i18n.utils.js`. Keys are flat dotted strings typed from the Italian catalog (`I18nKey`); `en.ts` and `pt-BR.ts` are `Record<I18nKey, string>` so TypeScript catches drift, and `scripts/check-locale-catalogs.mjs` catches it in `npm run lint` without a TS build. Placeholders are `{name}`. Locales are `it` (default), `en`, `pt-BR`: Portuguese copy is Brazilian (você, celular, tela). Resolution: the saved choice (`tempra.locale` in localStorage), else `matchLocale(navigator.languages)` by primary subtag (`pt-*` goes to `pt-BR`), else Italian. The footer picker is a native `<select>` with each language named in itself (`LOCALE_NAME`); the layout mirrors the locale onto `<html lang>`. Adding a key or a whole locale: [`../workflows/add-copy-or-a-locale.md`](../workflows/add-copy-or-a-locale.md). Labels that abbreviate a word (Stroop buttons) get their own `.short` key, since initials collide across languages.

## Design tokens

Every look sets the same colour tokens (`--bg`, `--bg-2`, `--bg-3`, `--fg`, `--fg-2`, `--line`, `--accent`, `--accent-2`, `--cool`, `--ok`, `--bad`, `--warn`, `--on-accent`) under its own `[data-look='<id>']` block in `src/app.css`, light theme included; every colour a view uses as text reads at 4.5:1 or more on that look's ground. The typefaces (`--font-display`, `--font-body`), the heading style (`--heading-style`, `--heading-case`, `--heading-tracking`) and `--mark` (a small decorative accent such as a dot, never text; defaults to `--accent`) have defaults in `:root`, and a look overrides only the ones it changes. The `@theme inline` bridge maps them to Tailwind utilities (`bg-bg-2`, `text-accent`, `font-display`) once for all looks, and the shared primitives (`.card`, `.btn`, `.stim`...) read them, so a look that only changes tokens already restyles every view. A look adds a class only for what the tokens cannot say.

The base look's identity lives on the Claude Design canvas "Tempra Brand" (https://claude.ai/artifact/6JbvJwk8r5RqrwRJybdYn2): marchio, palette, caratteri, tre schermate. The code mirrors it under `[data-look='base']` in `src/app.css`:

- Ground: asphalt `--bg` #0B0C0F, `--bg-2` #15171C, `--bg-3` #1F2229, chalk `--fg` #F5F6F2, `--fg-2` #9BA1A6, `--line` #2A2E36.
- Accent: volt `--accent` #CCFF00 (buttons, code, active tab, progress), `--accent-2` lighter volt for small text on dark, `--cool` #8AB4FF for charts only. Semantic `--ok`, `--warn`, `--bad` are never used as the accent.
- Light theme under `prefers-color-scheme: light`: volt stays on buttons (dark text on it), `--accent-2` turns to a dark olive so small volt text keeps contrast.
- Type: Saira Extra Condensed 800 italic for headings, numbers, codes (always uppercase); Saira 400 to 600 for body and tables; `.tnum` wherever digits line up. Fonts stay self-hosted (`e2e/fonts.spec.ts` fails on a CDN) and `static/fonts/OFL.txt` travels with them, as the SIL Open Font License asks.
- Shapes: no radius, no gradient, no shadow. Buttons are bibs: slanted edges with `clip-path`, text upright. Cards carry a 3px top rule (`.card`, volt with `.card-accent`). Status is a left rule on a `.badge`. The block progress is `.track`: lane stripes under a volt fill.
- The mark (`Brand.svelte`, `static/logo.svg`, `favicon.svg`, `icon-512.svg`, `apple-touch-icon.png`; `og/<slug>.png` are the 1200×630 link previews with the mark, the name and the tagline of each language, from `npm run og:images`; share `/en` or `/pt-br` for a preview and a first visit in that language): a slanted T whose stem is a pulse spike. Drawn as two shapes, 13% stroke, readable at 16px. Never outlined, never shadowed, never recoloured outside volt / asphalt / chalk.

## Copy

Athletes read between sets, out of breath: every visible line is short, one idea, no explanation. Anything that explains goes behind an `InfoTip` (tap "i") or into a closed `<details>`; the visible screen keeps only what you act on. Coach hints follow the same rule.

## Accessibility

Real `<button>` / `<a>` elements, labelled inputs (`for` / `id`), `role="status"` on the toast, `aria-label` on icon-only or colour-only controls (Stroop buttons carry the colour name). Respect `prefers-reduced-motion` (all transitions off).

## Native shells

`capacitor.config.ts` points both shells at `build/`. `npm run cap:sync` builds the web app and copies it in; `npm run cap:android` / `npm run cap:ios` also open the IDE. CI (`mobile.yml`) assembles a debug APK and compiles the iOS project unsigned on every PR. Icons and splash screens are still the Capacitor defaults.

Adding a Capacitor plugin changes tracked files: run `npm run cap:sync` and commit `ios/App/CapApp-SPM/Package.swift`, `android/capacitor.settings.gradle` and `android/app/capacitor.build.gradle`. Haptics go through `@capacitor/haptics` in the apps and `navigator.vibrate` on the web. The iOS Simulator has no haptics, so real vibration can only be confirmed on a physical phone.
