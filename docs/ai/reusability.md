# Reusability catalog

Everything shared that already exists. Search here and in the code before writing a component, a util, a constant, a store, a service or a type (rule 4 of the code standard). When you add something others could use, add its line here in the same PR.

## CSS primitives (`src/app.css`)

Prefer a Tailwind utility first, then one of these classes, then a new class, and only then a new component.

| Class                                                          | What it is                                                                                                    |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `.card`, `.card-accent`                                        | Panel with the 3px top rule; volt rule with `.card-accent`.                                                   |
| `.label`                                                       | Small uppercase field label.                                                                                  |
| `.input`                                                       | Text input and select.                                                                                        |
| `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-big`               | The slanted bib button and its variants; `:disabled` is styled.                                               |
| `.kpi` (`b` value, `span` label)                               | A big number with its caption; use through `Kpi.svelte`.                                                      |
| `.code`                                                        | A squad code in the display face.                                                                             |
| `.stim`, `.stim-small`                                         | The stimulus a game shows.                                                                                    |
| `.answers`, `.answers-4`, `.answers .btn`, `.answers .btn-pad` | The answer grid under a stimulus (two columns, four with `.answers-4`); `.btn-pad` makes a taller tap target. |
| `.hint`                                                        | The one-line rule shown under a game.                                                                         |
| `.badge`, `.badge-ok`, `.badge-warn`, `.badge-bad`             | Status with a left rule.                                                                                      |
| `.info-tip`                                                    | The note `InfoTip.svelte` opens.                                                                              |
| `.toggle-row`                                                  | A label plus switch row in a form.                                                                            |
| `.track` (with an `i` fill)                                    | The block progress bar: lane stripes under a volt fill.                                                       |
| `.tnum`                                                        | Tabular digits wherever numbers line up.                                                                      |

The primitives read the design tokens (`--bg`, `--fg`, `--accent`, ...), which every look sets under its own `[data-look]`: [`frontend/README.md`](./frontend/README.md#design-tokens). A view styles itself through them, so the same class looks right in every look that defines them.

## Components

| Component                                        | Props                                                                       | What it does                                                                                                                     |
| ------------------------------------------------ | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `ui/Brand.svelte`                                | `large?`                                                                    | The Tempra mark and wordmark.                                                                                                    |
| `ui/Kpi.svelte`                                  | `value`, `label`                                                            | One `.kpi` tile; its number carries `data-kpi-value`.                                                                            |
| `ui/Toast.svelte`                                | none                                                                        | Renders `toastStore`; mounted once in the layout. Call `toast(...)`, never mount it again.                                       |
| `ui/Sparkline.svelte`                            | `values`, `width?`, `height?`, `label?`                                     | Small SVG line of a series (the Tempra index history).                                                                           |
| `ui/InfoTip.svelte`                              | `text`, `label`                                                             | The "i" button that shows a detail on demand; where explanations go.                                                             |
| `ui/BlockInfoTip.svelte`                         | `squad`                                                                     | The "i" next to a squad's block: time pressure and when the coach last changed it.                                               |
| `session/BlockRunner.svelte`                     | `config`, `difficulty`, `onDone`, `onAbort`, `onGameChange?`                | Runs a recovery block: rotates games, owns the clock, scores, plays haptics; draws through views.                                |
| `ui/TrialTimer.svelte`                           | `durationMs`, `trialId`                                                     | The countdown bar of a trial, drawn from a model's `timerMs`; nothing when it is `undefined`.                                    |
| `ui/Distractors.svelte`                          | none                                                                        | Colour flashes and moving blobs over the stage.                                                                                  |
| `ui/LocaleSelect.svelte`                         | `class?`                                                                    | The language select (`data-tid="locale-select"`), read and set through `locale.store`; every look's footer.                      |
| `ui/HapticsToggle.svelte`                        | `class?`                                                                    | The labelled vibration switch (`data-tid="haptics-toggle"`) on `haptics.store`; the checkbox follows the label's `accent-color`. |
| `ui/LegalLinks.svelte`                           | `class?` (of each link)                                                     | The footer's privacy, terms and report links with their `data-tid`s, unwrapped so the footer lays them out.                      |
| `looks/index.ts` `ACTIVE_LOOK`, `viewsOf`        | `LookEntries<Views>`                                                        | The active look; a surface's views of it, the default look's where it has none.                                                  |
| `looks/<surface>.ts` `<SURFACE>_VIEWS`           | none                                                                        | The registries: `SHELL_VIEWS`, `PAGE_VIEWS`, `ATHLETE_VIEWS`, `COACH_VIEWS`, `GAME_VIEWS`.                                       |
| `looks/base/<surface>.ts`                        | the `<Surface>Views` of `types/look.ts`                                     | The base look's views of one surface (`BASE_SHELL_VIEWS` ... `BASE_GAME_VIEWS`).                                                 |
| `looks/essenziale/<surface>.ts`                  | `Partial<<Surface>Views>`                                                   | Essenziale's views of one surface (`ESSENZIALE_SHELL_VIEWS` ... `ESSENZIALE_GAME_VIEWS`), the rest from the default look.        |
| `looks/base/*.svelte`, `looks/base/games/*`      | the `<View>Props` of `types/look.ts`, `GameProps`                           | The base look's views: shell, pages, athlete, block, summary, coach, the six games.                                              |
| `looks/essenziale/ui/ActionBar.svelte`           | `label`, `detail?`, `href?`, button attributes                              | Essenziale's one action of a screen: the black bar across the bottom, label left, arrow right; a link when given `href`.         |
| `looks/essenziale/ui/Fold.svelte`                | `title`, `id?`, `open?`, children                                           | Essenziale's folded section: a hairline, the title, a plus that turns into a minus (landing, privacy, terms).                    |
| `looks/essenziale/ui/LegalPage.svelte`           | `page: 'privacy' \| 'terms'`, children                                      | Essenziale's frame of privacy and terms: the headline, lead and update date of `page`, the draft note, the folded sections.      |
| `looks/essenziale/ui/Arrow.svelte`               | none                                                                        | Essenziale's arrow of a way forward; steps ahead on its `group`'s hover (ActionBar, the landing's coach link).                   |
| `looks/essenziale/Shell.svelte` `--shell-header` | none                                                                        | The header's height as a CSS variable: a view fills the first screen with `min-h-[calc(100dvh-var(--shell-header))]`.            |
| `looks/essenziale/ui/MetaLine.svelte`            | `start`, `end?`                                                             | Essenziale's small grey line at the top of a screen (squad left, athlete right).                                                 |
| `looks/essenziale/ui/BigNumber.svelte`           | `value`, `size: 'huge' \| 'mid'`, element attributes                        | Essenziale's numbers: the one huge number of a screen, or a number in a row (pass `data-kpi-value` for a KPI).                   |
| `looks/essenziale/ui/ProgressLine.svelte`        | `share` (0 to 1), `label`                                                   | Essenziale's thin black progress line across the top.                                                                            |
| `looks/essenziale/ui/Headline.svelte`            | `text`, `as: 'h1' \| 'h2'`                                                  | Essenziale's one word of a screen in the display face, upright and as written ("Pronti?", a game's name).                        |
| `looks/essenziale/ui/Field.svelte`               | `id`, `label`, bindable `value`, `kind: 'code' \| 'text'`, input attributes | Essenziale's labelled input with no box: a squad code huge and spaced, or a name.                                                |
| `looks/essenziale/ui/Dot.svelte`                 | `tone: 'volt' \| 'ok' \| 'warn'`                                            | Essenziale's small dot: volt before the coach's voice, a status colour.                                                          |
| `games/TrialLoop.svelte.ts` `TrialLoop`          | `TrialLoopOptions`, `TrialTime`                                             | The trial cycle of the choice games: trial, first answer or deadline, report, pause, next.                                       |
| `games/<Game>.model.svelte.ts` `<Game>Model`     | `GameProps`                                                                 | A game's model: trials, timers, answers, `onTrial`. Every look's view of that game reads it.                                     |
| `games/mountGame.ts` `mountGame`                 | `Model`, `() => props`                                                      | Builds a game view's model, starts it on mount, stops it on unmount.                                                             |

## Utils (`src/lib/utils/`, pure, unit-tested where marked)

| Export                                                                                                             | What it does                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `isNullish`, `nonNullish` (`nullish.utils`)                                                                        | The only allowed null / undefined checks; type guards.                                                              |
| `t`, `matchLocale`, type `I18nKey` (`i18n.utils`, tested)                                                          | Translate a key with `{name}` placeholders and fallbacks; pick a locale from browser languages.                     |
| `isLegalDraft`, `legalValues` (`legal.utils`, tested)                                                              | Whether operator and contact are set; the `{owner}` / `{contact}` values or placeholders.                           |
| `gameScore`, `accuracyOf`, `meanRtOf`, `tempraIndex`, `adaptDifficulty` (`scoring.utils`, tested)                  | Every score, accuracy, mean reaction time, composite index and auto-adapt step.                                     |
| `verdictOf`, `indexBand`, types `Verdict`, `IndexBand` (`scoring.utils`, tested)                                   | How a block went (high, mid, low); where an index sits (ok, warn, bad). Views style these.                          |
| `toggleGame` (`config.utils`, tested)                                                                              | Adds or removes a game in catalog order.                                                                            |
| `POINTS_PER_CORRECT`, `PENALTY_PER_ERROR`, `ADAPT_UP_ACCURACY`, `ADAPT_DOWN_ACCURACY` (`scoring.utils`)            | The scoring and adaptation thresholds.                                                                              |
| `buildRoster`, `trendOf`, `indexOf` (`roster.utils`, tested)                                                       | One summary row per athlete from results plus presence; up / down / flat trend.                                     |
| `shareSlug`, `shareLocale`, `shareImagePath`, `shareMeta`, `defaultShareMeta`, `sharePage` (`share.utils`, tested) | Share addresses per language (`/en`, `/pt-br`), their preview tags and the page behind them.                        |
| `readLocal`, `writeLocal`, `removeLocal`, `clearLocal` (`storage.utils`)                                           | localStorage under the `tempra.` prefix that never throws.                                                          |
| `deviceId` (`device.utils`)                                                                                        | Stable per-browser id, the presence key.                                                                            |
| `randomInt`, `pick`, `shuffle` (`random.utils`)                                                                    | Random integer, element, shuffled copy.                                                                             |
| `sleep` (`random.utils`)                                                                                           | Promise that resolves after `ms`.                                                                                   |
| `lookFromParam` (`look.utils`, tested)                                                                             | The look a query value names (the dev preview `?look=<id>`), or `undefined`.                                        |
| `formatClock`, `formatDuration`, `formatWhen` (`time.utils`)                                                       | `m:ss`, `90 s` / `2 min`, localised date and time.                                                                  |
| `elapsedMs` (`time.utils`)                                                                                         | Whole milliseconds since a `performance.now()` reading: every reaction time.                                        |
| `motionMs` (`motion.utils`)                                                                                        | A motion's duration, or `0` when the device asks for reduced motion: wrap every JS-timed animation and delay in it. |

## Services (`src/lib/services/`)

| Export                                                                                                                                            | What it does                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `supabase()` (`supabase.service`)                                                                                                                 | The lazy Supabase client; the only place a client is created.               |
| `createSquad`, `getSquad`, `updateSquadConfig`, `submitResult`, `listResults`, `deleteAthleteResults`, `deleteSquad` (`squad.service`)            | One typed wrapper per RPC.                                                  |
| `joinSquadChannel`, type `SquadChannel` (`realtime.service`)                                                                                      | The squad channel: config updates, presence, result broadcast, live status. |
| `hapticTap`, `hapticCorrect`, `hapticWrong`, `hapticBlockEnd`, `hapticTrial`, `hapticsSupported`, `setHapticsEnabled` (`haptics.service`, tested) | Fire-and-forget vibration on native and web.                                |

## Stores (`src/lib/stores/`)

| Export                                                                                           | What it holds                                                                   |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `localeStore`, `setLocale` (`locale.store`)                                                      | Current locale, saved choice or browser match.                                  |
| `hapticsStore`, `setHaptics` (`haptics.store`)                                                   | The vibration switch, pushed into the haptics service.                          |
| `squadStore`, `setSquad`, `leaveSquad`, `athleteNameStore`, `setAthleteName` (`squad.store`)     | The squad joined as an athlete and the athlete's name, cached.                  |
| `coachStore`, `setCoachSession`, `clearCoachSession` (`coach.store`)                             | Code and coach key of the squad this device manages.                            |
| `resultsStore`, `addResult`, `readAdaptedDifficulty`, `writeAdaptedDifficulty` (`results.store`) | The athlete's own history on the device and the adapted difficulty per athlete. |
| `outboxStore`, `queueResult`, `flushOutbox` (`outbox.store`)                                     | Results not yet sent, flushed in order.                                         |
| `toastStore`, `toast` (`toast.store`)                                                            | The one transient message; call `toast(text)`.                                  |

## Constants (`src/lib/constants/`)

| Export                                                                                                                       | What it is                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `DEFAULT_SQUAD_CONFIG` (`config.constants`)                                                                                  | Default parameters; mirrors `default_squad_config()` in SQL.                 |
| `BLOCK_DURATIONS_S`, `GAME_DURATIONS_S` (`config.constants`)                                                                 | The durations a coach can choose.                                            |
| `BLOCK_TAIL_S`, `MIN_GAME_SLOT_S`, `INTERSTITIAL_MS` (`config.constants`)                                                    | Block runner timing.                                                         |
| `SQUAD_CODE_LENGTH`, `CONFIG_POLL_MS`, `RESULTS_POLL_MS` (`config.constants`)                                                | Code length and fallback poll intervals.                                     |
| `ladder`, `NBACK_N` (`config.constants`)                                                                                     | Read a five-entry difficulty ladder; the N-back ladder.                      |
| `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `LOCALE_TAG`, `LOCALE_NAME`, `LOCALE_STORAGE_KEY`, type `Locale` (`locale.constants`) | Locales, their BCP 47 tags, their own names, where the choice is saved.      |
| `SITE_ORIGIN` (`site.constants`)                                                                                             | The public address, for absolute URLs in link previews.                      |
| `STORAGE_PREFIX` (`storage.constants`)                                                                                       | The `tempra.` prefix of every localStorage key.                              |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (`supabase.constants`)                                                            | The project; public by design.                                               |
| `LEGAL_OWNER`, `LEGAL_EMAIL`, `TERMS_SECTIONS` (`legal.constants`)                                                           | Operator and contact for the legal pages; the order of the terms sections.   |
| `PRIVACY_SECTIONS`, type `PrivacySection` (`privacy.constants`)                                                              | The sections of the privacy notice, in order, for every look.                |
| `HOW_IT_WORKS` (`home.constants`)                                                                                            | The steps of "how it works" on the landing, in order, for every look.        |
| `LOOKS`, `DEFAULT_LOOK`, `LOOK_PREVIEW_PARAM`, type `LookId` (`looks.constants`)                                             | The looks, the default one, the dev preview parameter.                       |
| `STROOP_INKS`, `STROOP_LABEL_HEX`, type `StroopInk` (`stroop.constants`)                                                     | The Stroop colours and the label colour on them: the game's, never a look's. |
| `ATHLETE_NAME_MAX`, `SQUAD_NAME_MAX`, `COACH_MESSAGE_MAX`, `BLOCK_ENDING_S` (`config.constants`)                             | Input limits the RPCs enforce; when the block clock warns.                   |
| `it`, `en`, `ptBR` (`messages/`)                                                                                             | The catalogs; read them only through `t(...)`.                               |

## Types (`src/lib/types/`)

| Export                                                                                       | What it describes                                                                                    |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `GAME_KEYS`, `GameKey`, `Difficulty`, `SquadConfig`, `Squad`, `CoachSession` (`config`)      | The game keys (the one list of games), levels, the remote parameters, a squad, the coach credential. |
| `TrialOutcome`, `GameStats`, `BlockResult`, `RemoteResult` (`result`)                        | One trial, one game slot, one block on the device, one row from `list_results`.                      |
| `GameProps`, `GameModel` (`game`)                                                            | What every game view takes; what every game model offers (`start`, which returns the stop).          |
| `ShellViews`, `PageViews`, `AthleteViews`, `CoachViews`, `GameViews`, `<View>Props` (`look`) | The look contract: every view a look may draw, by surface, and the data and actions each one gets.   |
| `AthleteSummary`, `Trend` (`roster`)                                                         | One roster row, built by `buildRoster`, drawn by the roster view.                                    |
| `SquadPresence`, `PresenceStatus`, `ResultBroadcast` (`presence`)                            | What a device announces on the channel; the result broadcast payload.                                |

## Scripts and test helpers

| Path                                            | What it does                                                                                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/check-locale-catalogs.mjs`             | Fails `npm run lint` when a catalog misses a key of the Italian one or has an extra one.                                                              |
| `scripts/og-images.ts`                          | `npm run og:images`: renders `static/og/<slug>.png` per language from the catalog tagline; rerun after changing the tagline, the mark or the colours. |
| `scripts/test/register.mjs`, `lib-resolver.mjs` | Let `node --test` resolve `#lib/...` imports and compile `.svelte.ts` modules (the game models) with the Svelte compiler.                             |
| `src/tests/game-harness.ts`                     | `fakeClock`, `fixRandom`, `gameProps`: drive a game model's timers, `performance.now` and `Math.random` from a spec.                                  |
| `e2e/tsconfig.json`                             | Lets the e2e specs import `#lib/...` (the Stroop inks and the Italian catalog).                                                                       |
| `e2e/supabase-mock.ts`                          | `mockSupabase(page)`, `SQUAD_CODE`, `COACH_KEY`, `defaultConfig`: the whole RPC contract, offline.                                                    |
