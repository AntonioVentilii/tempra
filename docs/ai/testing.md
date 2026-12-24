# Testing

Two layers, nothing in between: unit specs for pure modules (plus `haptics.service`, the one side-effecting module tested with its platform stubbed), Playwright for everything a user does. There are no component tests.

## Unit (`src/tests/*.test.ts`)

- `npm test` runs `node --test` over `src/tests/*.test.ts` with TypeScript stripped on the fly (`--experimental-strip-types`). `scripts/test/register.mjs` loads `scripts/test/lib-resolver.mjs`, so specs import through `#lib/...` like the app does.
- Pure modules: one spec per module of `utils/` with logic worth a test (scoring, roster, progress, block, config, account, invite...), Spogliatoio's presets, every look's text colours against its ground (`look-tokens.test.ts` reads them from `src/app.css`), and the documented exception haptics (the service, with `navigator.vibrate` stubbed). Keep logic that deserves a test out of views and routes; move it to `src/lib/utils/` and test it there.
- Game models (`src/lib/components/games/*.model.svelte.ts` and `TrialLoop`): trials, deadlines, answers and reaction times, one spec per model (`flanker.test.ts`, `trial-loop.test.ts`...). The resolver compiles `.svelte.ts` modules with the Svelte compiler, so runes work under `node --test`. `src/tests/game-harness.ts` gives a fake clock that moves the timers and `performance.now` together (`fakeClock().advance(ms)`), a fixed `Math.random` (`fixRandom`) and the props with the outcomes they record (`gameProps`). Advance across a pause and a deadline in two steps: a timer set while the clock moves fires on the next advance.
- Style: `describe` / `it` from `node:test`, `assert` from `node:assert/strict`, a small factory with `Partial<T>` overrides for fixtures (`row(...)` in `src/tests/roster.test.ts`). One file per module, named after it (`scoring.utils.ts` → `scoring.test.ts`).
- A spec may spell out the values it expects; nothing else may (rule 5 of the code standard).

## End to end (`e2e/*.spec.ts`)

- `npm run e2e` runs Playwright (`playwright.config.ts`): chromium desktop plus Pixel 7, locale `it-IT`, the dev server on port 5173, one retry on CI. Specs are written against the Italian copy.
- Every look other than the default runs as a project of its own, named after it, on a phone, through the specs written against its views (`testMatch`). Those specs take `test` from `e2e/look.ts`: its `look` option makes `page.goto` open each page through the dev preview (`?look=<id>`), and links inside the app keep it. A spec that imports `test` from there runs unchanged on every look, but for one step where a look folds the coach's parameters away (Spogliatoio's "Altro"), and for what only one look draws: `athlete.spec.ts` reads level, XP and streak on Gioco alone.
- `e2e/supabase-mock.ts` intercepts every call to the Supabase host and plays the RPC contract back, so the suite is deterministic and never touches the live project. Mock state is per test: `const state = await mockSupabase(page)`, then set `state.config` before `page.goto`. `state.calls` records every RPC for assertions. The Realtime socket is mocked too: every join and push is accepted, `state.joined` lists the topics joined, `state.sent` the broadcasts the page sent (decoded), and `state.signal('config' | 'result')` plays, with no payload, the signal the database sends after a publish (which carries `updated_at`) or an athlete sends after a block. The mocked `update_squad_config` sends `config` itself. `joinSquad(page, { name })` joins from the squad link; `startBlock(page, { config })` also starts a block and waits for the first answers. `e2e/vibrations.ts` records `navigator.vibrate`, which tells a correct trial (15) from a wrong one (40). `mockSupabase` also marks "Ti piace così?" as already asked, so its modal stays out of specs about something else; `mockSupabase(page, { lookOffer: true })` lets it come (`look-choice.spec.ts`).
- Select by `data-tid` (`page.getByTestId(...)`, the configured `testIdAttribute`), by role and accessible name, by label, or by a field's id; inside a game by `[data-stim]` and `[data-answer]`, a KPI's number by `[data-kpi-value]`, a block in a list of results by `data-tid="result"`. Never by a CSS class: a look may not have it. Values that belong to a game (the Stroop inks) are imported from the app through `#lib/...` (`e2e/tsconfig.json`), never copied.
- One spec per surface or concern: `home`, `athlete`, `coach`, `program` (the coach's program and the block that follows it), `outbox`, `account`, `invite` (links, handles, members, the athlete's coach), `look-choice`, `haptics`, `stroop`, `games` (each game takes an answer), `analytics` (context, batches, erasure), `fonts` (fails if a font comes from a CDN).
- A new page, flow or RPC gets a spec, and the mock learns the RPC in the same PR.
- Locally without a Playwright download: `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers npx playwright test` where that folder exists; otherwise `npm run e2e:install` once.

## Static checks that act as tests

- `npm run check`: `svelte-check`, zero errors and zero warnings.
- `npm run lint` includes `scripts/check-locale-catalogs.mjs`: every catalog has exactly the Italian keys.
- CI's `site` job asserts the static export (`build/index.html`, `build/404.html`, `build/athlete.html`, `build/coach.html`, `build/CNAME`), see [`pr-and-ci.md`](./pr-and-ci.md#5-what-ci-runs).
- Haptics: the iOS Simulator has no vibration, so real feedback can only be confirmed on a physical phone.

Never skip, weaken or delete a test to get to green.
