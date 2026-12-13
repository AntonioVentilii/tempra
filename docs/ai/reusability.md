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

| Component                                     | Props                                                        | What it does                                                                                       |
| --------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `ui/Brand.svelte`                             | `large?`                                                     | The Tempra mark and wordmark.                                                                      |
| `ui/Kpi.svelte`                               | `value`, `label`                                             | One `.kpi` tile; its number carries `data-kpi-value`.                                              |
| `ui/Toast.svelte`                             | none                                                         | Renders `toastStore`; mounted once in the layout. Call `toast(...)`, never mount it again.         |
| `ui/Sparkline.svelte`                         | `values`, `width?`, `height?`, `label?`                      | Small SVG line of a series (the Tempra index history).                                             |
| `ui/InfoTip.svelte`                           | `text`, `label`                                              | The "i" button that shows a detail on demand; where explanations go.                               |
| `session/BlockRunner.svelte`                  | `config`, `difficulty`, `onDone`, `onAbort`, `onGameChange?` | Runs a recovery block: rotates games, owns the clock, scores, plays haptics; draws through views.  |
| `looks/index.ts` `VIEWS`, `ACTIVE_LOOK`       | none                                                         | The registry: every view of the active look, the default look's where it has none.                 |
| `looks/base/index.ts` `BASE_LOOK`             | `LookViews`                                                  | The base look: one view per entry of `ScreenViews` and `GameViews`.                                |
| `looks/base/*.svelte`                         | the `<View>Props` of `types/look.ts`                         | The base look's screens: header, footer, landing, privacy, terms, athlete, block, summary, coach.  |
| `looks/base/games/*.svelte`                   | `GameProps`                                                  | The base look's game views: `Stroop`, `GoNoGo`, `NBack`, `Flanker`, `Arithmetic`, `Trail`.         |
| `looks/base/TrialTimer.svelte`                | `durationMs`, `trialId`                                      | The countdown bar of a trial, drawn from a model's `timerMs`; nothing when it is `undefined`.      |
| `looks/base/Distractors.svelte`               | none                                                         | Colour flashes and moving blobs over the stage.                                                    |
| `looks/essenziale/index.ts` `ESSENZIALE_LOOK` | `PartialLookViews`                                           | Essenziale, spread from one file per part: `games/index.ts`, `athlete.ts`, `coach.ts`, `shell.ts`. |
| `games/TrialLoop.svelte.ts` `TrialLoop`       | `TrialLoopOptions`                                           | The trial cycle of the choice games: trial, first answer or deadline, report, pause, next.         |
| `games/<Game>.model.svelte.ts` `<Game>Model`  | `GameProps`                                                  | A game's model: trials, timers, answers, `onTrial`. Every look's view of that game reads it.       |

## Utils (`src/lib/utils/`, pure, unit-tested where marked)

| Export                                                                                                             | What it does                                                                                    |
| ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `isNullish`, `nonNullish` (`nullish.utils`)                                                                        | The only allowed null / undefined checks; type guards.                                          |
| `t`, `matchLocale`, type `I18nKey` (`i18n.utils`, tested)                                                          | Translate a key with `{name}` placeholders and fallbacks; pick a locale from browser languages. |
| `isLegalDraft`, `legalValues` (`legal.utils`, tested)                                                              | Whether operator and contact are set; the `{owner}` / `{contact}` values or placeholders.       |
| `gameScore`, `accuracyOf`, `meanRtOf`, `tempraIndex`, `adaptDifficulty` (`scoring.utils`, tested)                  | Every score, accuracy, mean reaction time, composite index and auto-adapt step.                 |
| `POINTS_PER_CORRECT`, `PENALTY_PER_ERROR`, `ADAPT_UP_ACCURACY`, `ADAPT_DOWN_ACCURACY` (`scoring.utils`)            | The scoring and adaptation thresholds.                                                          |
| `buildRoster`, `trendOf`, `indexOf`, types `AthleteSummary`, `Trend` (`roster.utils`, tested)                      | One summary row per athlete from results plus presence; up / down / flat trend.                 |
| `shareSlug`, `shareLocale`, `shareImagePath`, `shareMeta`, `defaultShareMeta`, `sharePage` (`share.utils`, tested) | Share addresses per language (`/en`, `/pt-br`), their preview tags and the page behind them.    |
| `readLocal`, `writeLocal`, `removeLocal`, `clearLocal` (`storage.utils`)                                           | localStorage under the `tempra.` prefix that never throws.                                      |
| `deviceId` (`device.utils`)                                                                                        | Stable per-browser id, the presence key.                                                        |
| `randomInt`, `pick`, `shuffle` (`random.utils`)                                                                    | Random integer, element, shuffled copy.                                                         |
| `sleep` (`random.utils`)                                                                                           | Promise that resolves after `ms`.                                                               |
| `lookFromParam` (`look.utils`, tested)                                                                             | The look a query value names (the dev preview `?look=<id>`), or `undefined`.                    |
| `formatClock`, `formatDuration`, `formatWhen` (`time.utils`)                                                       | `m:ss`, `90 s` / `2 min`, localised date and time.                                              |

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

| Export                                                                                                                       | What it is                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `DEFAULT_SQUAD_CONFIG` (`config.constants`)                                                                                  | Default parameters; mirrors `default_squad_config()` in SQL.               |
| `BLOCK_DURATIONS_S`, `GAME_DURATIONS_S` (`config.constants`)                                                                 | The durations a coach can choose.                                          |
| `BLOCK_TAIL_S`, `MIN_GAME_SLOT_S`, `INTERSTITIAL_MS` (`config.constants`)                                                    | Block runner timing.                                                       |
| `SQUAD_CODE_LENGTH`, `CONFIG_POLL_MS`, `RESULTS_POLL_MS` (`config.constants`)                                                | Code length and fallback poll intervals.                                   |
| `ladder`, `NBACK_N` (`config.constants`)                                                                                     | Read a five-entry difficulty ladder; the N-back ladder.                    |
| `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `LOCALE_TAG`, `LOCALE_NAME`, `LOCALE_STORAGE_KEY`, type `Locale` (`locale.constants`) | Locales, their BCP 47 tags, their own names, where the choice is saved.    |
| `SITE_ORIGIN` (`site.constants`)                                                                                             | The public address, for absolute URLs in link previews.                    |
| `STORAGE_PREFIX` (`storage.constants`)                                                                                       | The `tempra.` prefix of every localStorage key.                            |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (`supabase.constants`)                                                            | The project; public by design.                                             |
| `LEGAL_OWNER`, `LEGAL_EMAIL`, `TERMS_SECTIONS` (`legal.constants`)                                                           | Operator and contact for the legal pages; the order of the terms sections. |
| `PRIVACY_SECTIONS`, type `PrivacySection` (`privacy.constants`)                                                              | The sections of the privacy notice, in order, for every look.              |
| `LOOKS`, `DEFAULT_LOOK`, `LOOK_PREVIEW_PARAM`, type `LookId` (`looks.constants`)                                             | The looks, the default one, the dev preview parameter.                     |
| `STROOP_INKS`, type `StroopInk` (`stroop.constants`)                                                                         | The Stroop colours: the game's, never a look's.                            |
| `it`, `en`, `ptBR` (`messages/`)                                                                                             | The catalogs; read them only through `t(...)`.                             |

## Types (`src/lib/types/`)

| Export                                                                                  | What it describes                                                                                    |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `GAME_KEYS`, `GameKey`, `Difficulty`, `SquadConfig`, `Squad`, `CoachSession` (`config`) | The game keys (the one list of games), levels, the remote parameters, a squad, the coach credential. |
| `TrialOutcome`, `GameStats`, `BlockResult`, `RemoteResult` (`result`)                   | One trial, one game slot, one block on the device, one row from `list_results`.                      |
| `GameProps`, `GameModel` (`game`)                                                       | What every game view takes; what every game model offers (`start`, which returns the stop).          |
| `LookViews`, `PartialLookViews`, `ScreenViews`, `GameViews`, `<View>Props` (`look`)     | The look contract: every view a look may draw and the data and actions each one gets.                |
| `AthleteSummary`, `Trend` (`roster`)                                                    | One roster row, built by `buildRoster`, drawn by the roster view.                                    |
| `SquadPresence`, `PresenceStatus`, `ResultBroadcast` (`presence`)                       | What a device announces on the channel; the result broadcast payload.                                |

## Scripts and test helpers

| Path                                            | What it does                                                                                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/check-locale-catalogs.mjs`             | Fails `npm run lint` when a catalog misses a key of the Italian one or has an extra one.                                                              |
| `scripts/og-images.ts`                          | `npm run og:images`: renders `static/og/<slug>.png` per language from the catalog tagline; rerun after changing the tagline, the mark or the colours. |
| `scripts/test/register.mjs`, `lib-resolver.mjs` | Let `node --test` resolve `#lib/...` imports and compile `.svelte.ts` modules (the game models) with the Svelte compiler.                             |
| `src/tests/game-harness.ts`                     | `fakeClock`, `fixRandom`, `gameProps`: drive a game model's timers, `performance.now` and `Math.random` from a spec.                                  |
| `e2e/tsconfig.json`                             | Lets the e2e specs import `#lib/...` (the Stroop inks and the Italian catalog).                                                                       |
| `e2e/supabase-mock.ts`                          | `mockSupabase(page)`, `SQUAD_CODE`, `COACH_KEY`, `defaultConfig`: the whole RPC contract, offline.                                                    |
