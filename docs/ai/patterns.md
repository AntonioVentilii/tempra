# Patterns

The patterns Tempra really uses, each with an example to copy. When the code holds two styles, follow the one named here. The anti-patterns at the end exist in the code today: do not copy them, and fix one only in its own PR.

## Components (Svelte 5)

- **Props.** `let { a, b }: Props = $props();` with a named `interface Props` (`src/lib/components/session/BlockRunner.svelte:22`). A view takes its props type from the look contract instead (`let { roster, selected, onSelect }: RosterProps = $props();`, `src/lib/components/looks/essenziale/Roster.svelte:16`), and a game view takes `GameProps` (`src/lib/components/looks/essenziale/games/Flanker.svelte:8`).
- **Values from props are `$derived`.** `const total = $derived(blockLengthS(config));` (`src/lib/components/session/BlockRunner.svelte:33`). A plain `const` freezes the initial value and `svelte-check` warns (`state_referenced_locally`).
- **State seeded from a prop** uses `untrack(() => ...)`: `src/lib/components/looks/essenziale/ConfigForm.svelte:24`. A form that edits a copy of a prop is remounted by its parent with `{#key}` when the server value changes (`src/routes/coach/+page.svelte:317`); no `$effect` resync (eslint forbids the `$state` + `$effect` pair). A form view keeps its fields and hands them to its action on submit (`src/lib/components/looks/essenziale/AthleteJoin.svelte:23`); the route trims and checks them.
- **Event handlers are attributes:** `onclick={...}`, `onsubmit={(e) => { e.preventDefault(); ... }}`.
- **Views come from the registry of their surface:** `const { roster: Roster } = COACH_VIEWS;` then `<Roster {roster} ... />` (`src/routes/coach/+page.svelte:51`); a game view is dynamic, `const Game = $derived(GAME_VIEWS[key])` (`src/lib/components/session/BlockRunner.svelte:49`). Never import a look's view directly (eslint stops it).
- **A view draws, the model or the route decides.** What a view shows is a category or a value it gets, never a rule it applies: the Go/No-Go model says the stimulus's `tone` and `word` (`src/lib/components/games/GoNoGo.model.svelte.ts`), `verdictOf` and `indexBand` (`scoring.utils`) say how a block went, the route validates a publish and the runner passes the block's `hint` and `ending`. Values that belong to a game (`STROOP_INKS`, `FLANKER_ARROWS`) come from the game.
- **A control every look lays out is one `ui/` piece** that keeps the hooks, the accessible name and the store, and takes `class?: ClassValue` so each look styles it: `<LocaleSelect class="..." />` (`src/lib/components/ui/LocaleSelect.svelte`), `HapticsToggle`, `LegalLinks`. A look's footer composes them instead of copying the markup; where every look puts the same ones together, the group is one piece in `looks/common/` with the classes as props: `<DeviceSettings pickerClass="..." toggleClass="..." />` (`src/lib/components/looks/common/DeviceSettings.svelte`).
- **Test selectors** are `data-tid="..."` attributes (`src/lib/components/looks/essenziale/AthleteHome.svelte:34`), never CSS classes. Inside a game, `data-stim` marks the stimulus and `data-answer` every answer; `data-kpi-value` marks a KPI's number. Every look keeps them (`src/lib/types/look.ts`).

## Loops and subscriptions

- **Timers and async loops start in `onMount`** and are torn down in its return: the block clock, `src/lib/components/session/BlockRunner.svelte:75`.
- **A game is a model plus a view.** The model is a class in `src/lib/components/games/<Game>.model.svelte.ts` with `$state` fields, plain timers and a `start()` that returns its stop; the view gets it from `mountGame(<Game>Model, () => props)` (or through `mountWithFeedback`, `src/lib/components/games/feedback.svelte.ts`, which adds the last outcome for a right/wrong mark, as every view of Essenziale does), which runs it on mount and stops it on unmount, so the runner's `{#key}` remount gives every slot a fresh model. Reaction times are `elapsedMs(since)` (`time.utils`).
- **One trial, one answer, one deadline.** `TrialLoop` (`src/lib/components/games/TrialLoop.svelte.ts:38`) shows a trial, takes the first answer or the deadline (`:103`), reports it and pauses; later answers are ignored. A game gives it `time`: a `windowMs` that applies under time pressure, or a `showMs` that always moves on (N-back). The deadline lives in the model, never in what a view draws: `TrialTimer` only draws `timerMs`, keyed on `trialId`.
- **`$effect` only for subscriptions that must restart** when a dependency changes: the squad channel keyed by code, with its poll, and a cleanup that leaves the channel and clears the interval (`src/routes/athlete/+page.svelte:115`, `src/routes/coach/+page.svelte:241`).
- **Realtime first, poll as the safety net.** `joinSquadChannel` (`src/lib/services/realtime.service.ts:27`) carries the config and result signals and presence; sends are skipped while the socket is not live (`src/lib/services/realtime.service.ts:73`) because the poll catches up.

## State

- **Component-local state is runes;** cross-route browser state is a `svelte/store` `writable`.
- **A store is a `writable` plus named setters** that persist and set together: `src/lib/stores/coach.store.ts:8`. Readers subscribe with `$coachStore`; nobody calls `.set` from outside the store module.
- **localStorage only through `storage.utils`** (`readLocal`, `writeLocal`, `removeLocal`, `clearLocal`, `src/lib/utils/storage.utils.ts:7`): every key gets the `tempra.` prefix and storage that throws (private mode) never breaks the page. A list that must survive reloads and being offline is a `storedList` (same file), never a hand-written read, append and write: it checks what it reads back, caps its length and removes by identity.
- **Analytics: screens track, the service adds the context.** A route or a store calls `track('block_started', blockSetupOf(squad.config))` (`src/routes/athlete/+page.svelte`) with the props the catalog types (`analytics.constants.ts`), nothing else. The locale, squad and coach stores each push their own field into the service (`setAnalyticsContext`), as `haptics.store` pushes its switch, so the service imports no store. A component that owns a fact an event needs reports it in its callback (`BlockRunner`'s `onAbort(durationMs, game)`), so routes keep no copy of it. Track before the state that names the squad goes (`leaveSquad`, `removeSquad`), so the event still carries its code.
- **A plain flag where timing matters.** `haptics.store` pushes the switch into `setHapticsEnabled` (`src/lib/stores/haptics.store.ts:9`), so a trial never reads storage or a store on its way to the motor.

## Data access and errors

- **One lazy Supabase client:** `supabase()` (`src/lib/services/supabase.service.ts:8`), created on first use so prerendering never opens a connection.
- **One typed wrapper per RPC** in `squad.service.ts`, taking a single named-object argument and returning a domain type: `getSquad({ code })` (`src/lib/services/squad.service.ts:24`). A failed call throws `new Error(error.message)`; an empty result is `undefined`, not an error.
- **Stored config is merged over the defaults** (`normaliseConfig`, `src/lib/utils/config.utils.ts`), so rows written before a parameter existed keep working, and what this version does not know never reaches a screen: an unknown game is left out; an unknown look or way to run the block, and a level or a length out of bounds, fall back to the default.
- **Routes catch and tell the user.** A service error becomes a translated toast (`src/routes/coach/+page.svelte:73`); a transient poll failure is swallowed with a comment saying the poll retries (`src/routes/coach/+page.svelte:130`).
- **Never lose a result.** A block that fails to submit goes to the outbox (`src/routes/athlete/+page.svelte:217`), flushed in order on load and on `online` (`src/lib/stores/outbox.store.ts`); the outbox is a `storedList`, like the analytics queue.
- **Guard against stale loads.** A generation counter bumped on every hand-over (`src/routes/coach/+page.svelte:43`, checked at `:119`) stops an in-flight load from restoring deleted data.
- **Fire and forget around a reaction time.** Haptics are never awaited and never throw (`src/lib/services/haptics.service.ts:30`).

## Functions and values

- **Named-object parameters** for anything with more than one argument or any optional one: `t({ locale, key, values })` (`src/lib/utils/i18n.utils.ts:19`), `gameScore({ correct, wrong, penalty })` (`src/lib/utils/scoring.utils.ts:12`). Tiny one-argument helpers stay positional (`formatClock(seconds)`).
- **Early returns** over nesting: `src/routes/athlete/+page.svelte:69`.
- **Arrow function exports** (`export const fn = (...) => ...`), never `function` declarations.
- **Constants next to their owner, `UPPER_SNAKE`:** module-private ones at the top of the file (`TREND_WINDOW`, `src/lib/utils/roster.utils.ts:6`), shared ones in `constants/`.
- **Difficulty ladders** are five-entry arrays at the top of the game's model, read with `ladder(...)` (`src/lib/components/games/Flanker.model.svelte.ts:13`).
- **Scoring is pure** and tested: `src/lib/utils/scoring.utils.ts`. The UI shows what it returns and never recomputes it.

## Anti-patterns found in the code

Each is a named follow-up. Do not copy it; fix it only in a PR of its own.

- **The game list is written twice:** `GAME_KEYS` (`src/lib/types/config.ts:1`) and `DEFAULT_SQUAD_CONFIG.games` (`src/lib/constants/config.constants.ts:6`). New code reads `GAME_KEYS`.
- **`mean` is written inline three times** (`src/lib/utils/roster.utils.ts:16`, `:52`, `src/lib/utils/scoring.utils.ts:32`), and the same `reduce` sum appears in `src/lib/utils/scoring.utils.ts:23`, `src/lib/services/squad.service.ts:74` and `src/routes/athlete/+page.svelte:187`.
- **Block result assembly lives in a route:** `finish` (`src/routes/athlete/+page.svelte:176`) computes score, accuracy and index, untested. It belongs in `scoring.utils`.
- **A repeated block in a route:** the coach page repeats the `busy` / `try` / toast / `finally` block five times (from `src/routes/coach/+page.svelte:61` to `:210`).
- **The runner knows one game's ladder:** `BlockRunner` reads `NBACK_N` for the hint it passes to the block view (`src/lib/components/session/BlockRunner.svelte:55`), and `NBACK_N` sits in `config.constants.ts` while every other ladder sits in its game's model.
- **Two class strings repeated across the base views:** the small ghost button `btn btn-ghost px-3 py-2 text-sm` (`AthleteHistory`, `ResultsTable`, `SquadCard`, `SquadDelete`, `Privacy`) and the card subheading `text-fg-2 text-base font-bold tracking-[.08em]` (six views). A `.btn-small` and a `.card-title` primitive in `src/app.css` would hold them once; check pixel parity, since the utilities and the unlayered primitives cascade differently.
- **`sleep` lives in `random.utils`** (`src/lib/utils/random.utils.ts:16`): it is about time, not chance.
- **Dynamic i18n keys are cast:** `` `game.${key}.name` as I18nKey `` appears twelve times (for example `src/lib/components/looks/essenziale/Block.svelte:60`). A typed helper would remove the casts.
- **An error matched by its message text:** `UNKNOWN_SQUAD = 'unknown squad'` (`src/lib/stores/outbox.store.ts:7`) couples the client to the wording of a SQL `raise`.
- **A double cast in the service worker:** `self as unknown as ServiceWorkerGlobalScope` (`src/service-worker/index.ts:13`), listed in the eslint baseline; `declare const self: ServiceWorkerGlobalScope` types it without a cast.
- **A limit mirrored by hand:** `HISTORY_LIMIT = 1000` (`src/routes/coach/+page.svelte:31`) repeats the cap inside `list_results`.
