# Frontend

SvelteKit 3, Svelte 5 (runes), TypeScript, Tailwind 4, static adapter with `404.html` fallback, `ssr = false` (state lives in the browser). Kit options live in the `sveltekit({...})` call in `vite.config.ts`; there is no `svelte.config.js`.

Where files go and which way imports point: [`../structure.md`](../structure.md). Svelte 5, state, loop and service patterns: [`../patterns.md`](../patterns.md). Shared components, utils and CSS classes: [`../reusability.md`](../reusability.md). Tests: [`../testing.md`](../testing.md). This page keeps what is specific to the frontend.

## Looks

A look is how Tempra looks, never what it does. It is a folder of views, `src/lib/components/looks/<id>/`, plus its tokens under `[data-look='<id>']` in `src/app.css`, registered in one registry per surface; its id is in `LOOKS` (`src/lib/types/look.ts`, next to the contract, like `GAME_KEYS`; `DEFAULT_LOOK` is in `src/lib/constants/looks.constants.ts`). The contract is `src/lib/types/look.ts`: every view a look may draw, grouped by surface (shell, pages, account, athlete, coach, games), with the data and actions each one gets. Each surface has its registry (`src/lib/components/looks/<surface>.ts`), so a route loads only its own views. `DEFAULT_LOOK` provides every view (TypeScript checks it); any other look provides only what it redraws, and `viewsOf` fills the rest from the default. Adding one: [`../workflows/add-a-look.md`](../workflows/add-a-look.md).

- **Logic stays out of views.** Routes and `BlockRunner` keep stores, services, realtime, the outbox, presence, clocks and validation, and hand views data and actions; a game's rules live in its model, and shared judgements in utils (`verdictOf`, `indexBand`, `toggleGame`, and a look's rewards in `progress.utils`). A view only draws what it gets, as categories it styles (a Go/No-Go `tone`, an index band), and calls its actions.
- **Activation.** `app.html` carries `data-look` on `<html>`, filled at prerender with `DEFAULT_LOOK` (`hooks.server.ts`), so the tokens apply before the app starts; the layout keeps the attribute on the look on screen, `lookStore` (`src/lib/stores/look.store.ts`), like `lang`. The registries read that store each time a view is used, so a route takes its views in `$derived` (or reads them in its markup) and a change of look redraws the screen; analytics stamps every event with it. The store resolves, in order: the dev preview, this device's pick (`setLook`, from the footer's picker or the offer), the look of the squad the device joined (`look` in `SquadConfig`), the default. `BlockRunner` holds it (`holdLook`) while a block runs, so a change waits for the block's end. `offerLooks` asks "Ti piace così?" once per device after a first use (the athlete route after a block, the coach route on the first visit with a squad); the layout draws the active look's `lookOffer` view while `lookOfferStore` is open.
- **Preview.** On the dev server only, `?look=<id>` on the first load shows that look until the next reload (`LOOK_PREVIEW_PARAM`). `dev` is false in every build, so the preview never reaches the site or the apps.
- **Stable hooks.** Every look keeps the `data-tid` attributes of the default look, `data-stim` on a game's stimulus, `data-answer` on every answer, `data-kpi-value` on a KPI's number, the same accessible names, and real buttons, links and labelled inputs. The e2e specs select only by these.
- **What belongs to the game.** The Stroop inks, in a shade for a dark ground (`hex`) and one for a light ground (`lightHex`), and their label colour (`STROOP_INKS`, `STROOP_LABEL_HEX`), the Flanker arrows (`FLANKER_ARROWS`, also the answers' accessible names) and every rule are the game's: a look draws with them and never changes them.
- **Shared pieces** with no look of their own (`TrialTimer`, `Distractors`, `Sparkline`...) live in `src/lib/components/ui/` and draw from the tokens; a look never imports another look's files.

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

`t({ locale: $localeStore, key, values })` from `#lib/utils/i18n.utils.js`. Keys are flat dotted strings typed from the Italian catalog (`I18nKey`); `en.ts` and `pt-BR.ts` are `Record<I18nKey, string>` so TypeScript catches drift, and `scripts/check-locale-catalogs.mjs` catches it in `npm run lint` without a TS build. Placeholders are `{name}`. Locales are `it` (default), `en`, `pt-BR`: Portuguese copy is Brazilian (você, celular, tela). Resolution: the saved choice (`tempra.locale` in localStorage), else `matchLocale(navigator.languages)` by primary subtag (`pt-*` goes to `pt-BR`), else Italian. The footer picker is a native `<select>` with each language named in itself (`LOCALE_NAME`); the layout mirrors the locale onto `<html lang>`. Adding a key or a whole locale: [`../workflows/add-copy-or-a-locale.md`](../workflows/add-copy-or-a-locale.md).

## Design tokens

Every look sets the same colour tokens (`--bg`, `--bg-2`, `--bg-3`, `--fg`, `--fg-2`, `--line`, `--accent`, `--accent-2`, `--cool`, `--ok`, `--bad`, `--warn`, `--on-accent`) under its own `[data-look='<id>']` block in `src/app.css`, light theme included; every colour a view uses as text reads at 4.5:1 or more on that look's ground. The typefaces (`--font-display`, `--font-body`), the heading style (`--heading-style`, `--heading-case`, `--heading-tracking`) and `--mark` (a small decorative accent such as a dot, never text; defaults to `--accent`) have defaults in `:root`, and a look overrides only the ones it changes. The `@theme inline` bridge maps them to Tailwind utilities (`bg-bg-2`, `text-accent`, `font-display`) once for all looks. The few shared primitives left in `src/app.css` (`.heading`, `.label`, `.info-tip`, `.toggle-row`, `.tnum`) and the pieces in `src/lib/components/ui/` (`TrialTimer`, `Distractors`, `Sparkline`, `InfoTip`...) read the tokens, so they fit any look. Everything else is drawn by the look: Essenziale's own pieces live in `src/lib/components/looks/essenziale/ui/` (`ActionBar`, `BigNumber`, `MetaLine`, `ProgressLine`, `Dot`, `Field`, `Fold`, `TextButton`...) and its games in `looks/essenziale/games/` (`Stage`, `Zone`). A look's game pieces share their props through the contract (`GameStageProps`, `GameAnswerProps`). A new look reuses the tokens and the shared pieces, and adds its own pieces in its folder.

Essenziale is the default look (the only one since 2026-12-13; it replaced the first, track-and-field look). Its tokens are under `[data-look='essenziale']` in `src/app.css`:

- Ground: chalk `--bg` #F3F2EE, `--bg-2` #EAE8E2, `--bg-3` #DFDDD6, ink `--fg` #0B0C0F, `--fg-2` #66696E, `--line` #D9D7D0. Light only: the chalk is the look.
- Action: black (`--accent` #0B0C0F, `--on-accent` chalk), the one big bar at the bottom of a screen (`ui/ActionBar`). Volt #B8E600 is only a small mark (`--mark`: the dot before the coach's message, the pulse of "in a block"), never text. `--accent-2` (dark olive #4F6B00), `--cool`, `--ok`, `--warn`, `--bad` read at 4.5:1 or more on the chalk.
- Type: Saira Extra Condensed 800 for the display words and the numbers, upright and as written (`--heading-style`, `--heading-case`, `--heading-tracking` in `:root`); Saira 400 to 600 for body and tables; `.tnum` wherever digits line up. Fonts stay self-hosted (`e2e/fonts.spec.ts` fails on a CDN) and `static/fonts/OFL.txt` travels with them, as the SIL Open Font License asks.
- Shapes: no cards, no borders, no shadows; one thing on screen at a time, huge numbers (`ui/BigNumber`), a quiet meta line at the top (`ui/MetaLine`), thin progress lines (`ui/ProgressLine`).
- The mark (`static/logo.svg`, `favicon.svg`, `icon-512.svg`, `apple-touch-icon.png`; `og/<slug>.png` are the 1200×630 link previews with the mark, the name and the tagline of each language, from `npm run og:images`): a slanted T whose stem is a pulse spike, from the Tempra Brand canvas (https://claude.ai/artifact/6JbvJwk8r5RqrwRJybdYn2). The app icons and the link previews keep the asphalt and volt of the brand.
- The app shell follows the ground: `theme-color` in `src/app.html`, `static/manifest.webmanifest`, and the web view, splash and status bar in `capacitor.config.ts` (`GROUND`) are the chalk.

Gioco is the second look, in the works: on the dev server only, with `?look=gioco`, until it draws every view and the device's choice lets an athlete pick it. Its tokens are under `[data-look='gioco']`:

- Ground: night `--bg` #0F1219, `--bg-2` #181C26, `--bg-3` #222735, ink `--fg` #F5F6F2, `--fg-2` #9AA0AC, `--line` #2C3242. Dark only: the night is the look.
- Action: volt (`--accent` #CCFF00, `--on-accent` #0E1118), also the headline colour; amber `--accent-2` #FFB547 for records. `--cool` #8AB4FF, `--ok` #5EE0A0, `--warn` #FFD25E, `--bad` #FF7A6B. Contrast on the ground: `--fg` 17.3, `--accent` 15.9, `--warn` 13.1, `--ok` 11.3, `--accent-2` 10.7, `--cool` 9.0, `--bad` 7.4, `--fg-2` 7.1; ink on volt 16.1.
- Type: the shared typefaces, headings italic, uppercase, no tracking (`--heading-style`, `--heading-case`, `--heading-tracking`).
- Shapes: rounded cards on `--bg-2`, a volt action that presses down into its darker step (`ui/press.css`: `ActionButton`, the athlete's round start, the games' `Pad`), Tempo's light speech bubble (`ui/Bubble`), boxed inputs that light up in volt (`ui/Field`).
- Shell: a cool glow from the top of the night, Tempo standing next to the name as the mark, the tabs as chips (volt when active), and a footer card whose first row holds the device's settings as chips (language, look, vibration). Privacy and terms draw `legalPage(...)` as folded cards with a volt key (`ui/LegalPage`).
- Tempo (`looks/gioco/ui/Tempo.svelte`): the mascot, a pictogram runner in volt that runs while you play, sprints on a right answer, stumbles on a wrong one and jumps at the end of a block. Every game puts him on a track over the stimulus card (`looks/gioco/games/Stage`), with the run of right answers in amber once it starts; the answers are pads that press down (`Pad`), the Stroop inks in their `hex` shade. The level, XP, streak, stars and records around it come from `progress.utils`, derived from the device's blocks: the athlete views get every block of the athlete on the device as `history`, and each look decides how many of them it lists (Essenziale its latest 8, `essenziale/ui/recent.ts`).
- The coach's squad (`looks/gioco/Roster.svelte`): one small Tempo per athlete, in the athlete's colour (`athleteColorOf` in `ui/athletes.ts`, one of the tokens `--athlete-1..6`), with level and last index; it runs in a block, waits online, rests dim offline. The squad card shows the code as a big volt badge.

Spogliatoio is the third look, in the works: the locker room as a chat. On the dev server with `?look=spogliatoio`, and in the pickers, while it draws its views. Its tokens are under `[data-look='spogliatoio']`:

- Ground: warm night `--bg` #191613, bubbles on `--bg-2` #25201B (the coach's, the app's) and `--bg-3` #312A23 (the athlete's own), ink `--fg` #F3EDE4, `--fg-2` #A89C8D, `--line` #3A322A. Dark only: the room at night.
- Action: volt (`--accent` #CCFF00, `--on-accent` #15120F): the send button, the numbers, live. Amber `--accent-2` #FFC857, `--cool` #6FA8FF, `--ok` #4FD38A, `--warn` #FFD25E, `--bad` #FF7A6B. Contrast on the ground: `--fg` 15.5, `--accent` 15.3, `--warn` 12.6, `--accent-2` 11.7, `--ok` 9.5, `--cool` 7.5, `--bad` 7.1, `--fg-2` 6.7 (5.3 on `--bg-3`); ink on volt 15.9.
- Type: the shared typefaces, headings italic, uppercase, slightly tracked.
- Athletes: an avatar with their initials in `--on-accent` on their colour (`athleteColorOf`, tokens `--athlete-1..6`).
- Shell and pages: the mark and the two rooms as a pill switch on top, the device's settings as pills on a footer card (language, look, vibration). The landing is the room's door (Tempra says what Tempra is for, the athlete's way in is the send button, the coach's a quieter reply), then how it works and the games as Tempra's messages. Privacy and terms are told by Tempra (`ui/LegalPage`); "Ti piace così?" is Tempra asking, each look a reply to tap, keeping this one the send button.
- Shapes: no cards, forms or tables. Each screen is a room: a `Topbar` with the squad, a `Thread` of `Message`s that scrolls inside the screen and opens on the newest, and a `Composer` at the bottom with the fields and the volt `Send` pill. Tempra (`from="app"`) types what the app says (`Typed`); the coach (`from="coach"`) speaks the squad's message and parameters; the athlete's blocks are their own messages on the right (`Posted`). The summary posts the block in the room and Tempra answers with the verdict.
- Coach: the squad on a `Topbar` with its code and live, the athletes as a strip of avatars ringed by where they are (a turning volt ring in a block, a light one online, dim away), their blocks and the squad's latest arriving as their messages (`ResultMessage`). The instruction is a message: three presets (`ui/presets.ts`) set the level and the block length, the switches are chips, the rest of the parameters sit under "Altro", and the message with its round send button publishes, the same action as every look's form. Starting a squad, its links and members, and deleting it are Essenziale's views in Spogliatoio's tokens.
- Games (`looks/spogliatoio/game-parts.ts`: `games/Stage` and `games/Pad`, with which every shared view of `looks/common/games/` draws, Go/No-Go's disc included): the stimulus on a card like a big message, the run of right answers as a volt pill and the last answer's mark as a small reply bubble over it, the answers as large rounded pads (`Pad`), the Stroop inks in their `hex` shade.

Sprint is the third look, in the works: on the dev server with `?look=sprint`, and in the footer's picker and "Ti piace così?" like every id in `LOOKS`; what it does not redraw yet comes from Essenziale. Its tokens are under `[data-look='sprint']`:

- Ground: asphalt in three steps (`--bg`, `--bg-2`, `--bg-3`), chalk ink (`--fg`, `--fg-2`). Dark only: the asphalt is the look.
- Action: volt (`--accent`); scoreboard amber (`--accent-2`) for the index and records; a hot red (`--bad`) for the start word and the misses. `--tartan` is the red of the coach's running track, a ground that only white text sits on. The values and their contrast are in the block itself, checked by `src/tests/look-tokens.test.ts`.
- Type: the shared typefaces, headings italic, uppercase, no tracking.
- Athlete: the athlete is a race bib (`AthleteHome`): the latest index as its number, the name and the squad's code under it, the last blocks as laps (`ui/Laps`, as at the end of a block), the coach's message running above like a stadium scoreboard (standing and wrapped under reduced motion), then the volt start line (`ui/GoButton`). Between games a 3, 2, 1, go (`Countdown`) draws the pause the block runner already takes (`INTERSTITIAL_MS`), never longer. The end of a block is a scoreboard (`Summary`): the index rolls into place in amber, with the change since the last block, the record, three tiles, a split per game and the last laps.
- Games (`looks/sprint/games/Stage`, with the shared views in `looks/common/games/`): every trial of a choice game runs into a dashed lane from the right; a right answer sends its points flying (`POINTS_PER_CORRECT`), the run heats a combo from volt to amber to red, a miss flashes the lane red and shakes it (`playMotion`, never under reduced motion). The answers are slanted blocks (`Pad`, a skew, so the focus ring follows), the Stroop inks in their `hex` shade.
- Coach: the squad is a race board (`Roster`): a skewed running track on `--tartan`, one lane per athlete, each a bib ahead or behind by the latest index (the leader just before the finish, no block yet on the start line; volt in a block, chalk online, an outline away), then the ranking (`rankedByIndex`), which is the list the coach opens an athlete from; the track only draws it and is hidden from screen readers. The squad's code is printed like a race bib (`SquadCard`).
- Shell and pages: faint volt speed lines behind everything (still, so nothing moves behind a game), the volt mark and the name, the tabs as slanted plates, a chequered line over the footer, whose settings (language, look, vibration) are plates with a volt edge. The landing runs its line in huge and volt over the start line; privacy and terms draw `legalPage(...)` as numbered heats, folded until asked (`ui/LegalPage`).

## Copy

Athletes read between sets, out of breath: every visible line is short, one idea, no explanation. Anything that explains goes behind an `InfoTip` (tap "i") or into a closed `<details>`; the visible screen keeps only what you act on. Coach hints follow the same rule.

## Accessibility

Real `<button>` / `<a>` elements, labelled inputs (`for` / `id`), `role="status"` on the toast, `aria-label` on icon-only or colour-only controls (Stroop buttons carry the colour name). Respect `prefers-reduced-motion` (all transitions off).

## Native shells

`capacitor.config.ts` points both shells at `build/`. `npm run cap:sync` builds the web app and copies it in; `npm run cap:android` / `npm run cap:ios` also open the IDE. CI (`mobile.yml`) assembles a debug APK and compiles the iOS project unsigned on every PR. Icons and splash screens are still the Capacitor defaults.

Adding a Capacitor plugin changes tracked files: run `npm run cap:sync` and commit `ios/App/CapApp-SPM/Package.swift`, `android/capacitor.settings.gradle` and `android/app/capacitor.build.gradle`. Haptics go through `@capacitor/haptics` in the apps and `navigator.vibrate` on the web. The iOS Simulator has no haptics, so real vibration can only be confirmed on a physical phone.
