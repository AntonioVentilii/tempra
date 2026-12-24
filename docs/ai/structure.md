# Structure

## Folder taxonomy (closed)

```
src/
  app.css                     design tokens per look under [data-look='<id>'], @theme bridge to Tailwind, shared primitives
  app.html                    font preload, manifest, favicon, apple-touch-icon, %tempra.share% for the description and link preview tags, %tempra.look% for data-look on <html> (fonts are self-hosted in static/fonts, @font-face in app.css)
  hooks.server.ts             at prerender, fills %tempra.share% with the Italian tags from share.utils and %tempra.look% with DEFAULT_LOOK
  service-worker/             offline shell (cache-first assets, network-first pages), its own tsconfig, type-checked by `npm run check`
  routes/
    +layout.svelte            the look's shell (header, page, footer), the title of the page on screen, Toast, <html lang> and <html data-look>, starts analytics
    +layout.ts                ssr = false, prerender
    +page.svelte              landing (the look's view)
    [slug]/+server.ts         prerendered share pages /it, /en, /pt-br: preview tags in that language, then save it and open /
    athlete/+page.svelte      wiring (squad, realtime, outbox, presence, results) → join, home, BlockRunner, summary views
    coach/+page.svelte        wiring (session, the signed-in person's squads, realtime, polls, publish, erasure) → my squads, start, squad card, roster, history, config, results, delete views
    coach/SquadPeoplePanel.svelte the actions on who is in the open squad (links, members, requests), with the page's `run`, `erase` and load; the page reads the people with the rest of the squad → squad invites, squad members views
    coach/MyAthletesPanel.svelte the signed-in coach's athletes outside any squad (invite by handle, avulso, waiting), read and acted on by itself
    coach/AthleteProgramPanel.svelte one athlete's own program, opened from a squad's members or the athletes without a squad
    coach/ready-program.ts    a form's program ready to save, for the squad and for an athlete: the message trimmed, refused with no game
    account/CoachPanel.svelte  the signed-in athlete's coach and invites on the profile: earlier results, leaving, no longer waiting, answering an invite by handle; read and acted on by itself
    join/+page.svelte         a squad's link (`/join?invite=…`): what it opens, sign-in and name through /account and back, joining → invite view
    account/+page.svelte      wiring (sign-in by e-mail code or provider, a provider's return, profile, connections, deleting the account) → sign-in, code, profile views; in the menu once `ACCOUNTS_LEGAL.inMenu` is on
    privacy/+page.svelte      the erase action → privacy view, one section per entry of PRIVACY_SECTIONS
    terms/+page.svelte        the terms view, one section per entry of TERMS_SECTIONS (terms.<id>.title|text)
  lib/
    components/
      games/                  one model per game (<Game>.model.svelte.ts: trials, timers, deadline, answers, onTrial), TrialLoop.svelte.ts (the cycle the choice games share), mountGame.ts, feedback.svelte.ts (mountGame plus the last answer's outcome)
      looks/                  index.ts (viewsOf, which follows look.store) + one registry per surface (shell, pages, account, athlete, coach, games .ts), game-parts.ts (each look's stage and answer) + one folder per look
        essenziale/           the default look: one file per surface listing its views (shell.ts ... games.ts), one view per screen, games/ (its stage, its answer and the game views it does not share), ui/ (pieces several of its views share)
        common/               pieces several looks share that compose ui/ pieces (DeviceSettings: the footer's language, look and vibration), and:
        common/games/         the game views every look may register: each draws its game with the stage and answer of the look on screen (game-parts.ts, GAME_PARTS)
      session/                BlockRunner (the block clock; mounts the active look's block and game views)
      ui/                     pieces with no look of their own, drawn from the tokens (Toast, Sparkline, QrCode, InfoTip, TrialTimer, Distractors, the selects, the footer's switches and links...), and the helpers every look or panel shares (controls, athletes, steps, runner)
    constants/                account, analytics (event catalog), config, home, legal, locale, looks, privacy, site, storage, stroop, supabase, messages/{it,en,pt-BR}.ts
    services/                 supabase.service (lazy client), account.service (sign-in, profile, connections), google-sign-in.service (the apps' own Google sign-in), squad.service (RPC wrappers), coaching.service (the coaching link's RPCs), realtime.service (channel: config and result signals, presence), haptics.service (fire-and-forget vibration), analytics.service (track, device queue, batches, erasure)
    stores/                   account (who is signed in), locale, look, haptics, squad (athlete side), coach, results (local history), outbox (unsent results), toast
    types/                    account, analytics (role, platform, screen, entry), config, result, game, look (the look contract), presence, roster
    utils/                    one module per topic, each `<topic>.utils.ts` (the catalog is in reusability.md)
  tests/                      node --test specs, `#lib/...` imports resolved by scripts/test/lib-resolver.mjs
e2e/                          Playwright specs + supabase-mock.ts (every RPC intercepted, no network)
supabase/migrations/          append-only SQL history of the live project
scripts/                      check-locale-catalogs.mjs (run by npm run lint), og-images.ts (npm run og:images, renders static/og/*.png), test/ (the #lib resolver for node --test)
static/                       fonts (with OFL.txt), icons, manifest, CNAME
android/, ios/                Capacitor shells; `npm run cap:sync` copies build/ into them. Generated web assets inside them are gitignored.
```

New code goes into the folder that already owns the concern. No new top-level folder and no new folder under `src/lib/` without an explicit ask.

## Where new code goes

| You are writing...                                   | It goes in                                                    | Named                        |
| ---------------------------------------------------- | ------------------------------------------------------------- | ---------------------------- |
| A pure function (no DOM, no network, no storage)     | `src/lib/utils/<topic>.utils.ts`, with a spec in `src/tests/` | `camelCase` export           |
| A call to Supabase (RPC or channel)                  | `src/lib/services/<topic>.service.ts`                         | verb first: `getSquad`       |
| Browser state shared across routes, persisted or not | `src/lib/stores/<topic>.store.ts`, a `writable` plus setters  | `<topic>Store`, `set<Topic>` |
| A fixed value, list, ladder or limit                 | `src/lib/constants/<topic>.constants.ts`                      | `UPPER_SNAKE`                |
| A shape shared by more than one module               | `src/lib/types/<topic>.ts`                                    | `PascalCase`                 |
| User-visible text                                    | every catalog under `src/lib/constants/messages/`             | `area.thing.detail` key      |
| A game                                               | a model in `src/lib/components/games/`, a view per look       | see the workflow             |
| How a screen or a game looks                         | a view in `src/lib/components/looks/<look>/`                  | see the look workflow        |
| The props of a view                                  | `src/lib/types/look.ts`, the look contract                    | `<View>Props`                |
| A primitive used by both sides                       | `src/lib/components/ui/` or a class in `src/app.css`          | `PascalCase.svelte`          |
| A page                                               | `src/routes/<path>/+page.svelte`, plus an e2e spec            |                              |
| A database change                                    | a new `supabase/migrations/YYYYMMDDHHMMSS_<snake_case>.sql`   |                              |

A route wires stores, services and views together and keeps every action (what happens on a tap); its markup is the active look's views, which get only data and actions. Logic worth a test does not live in a route or a view: move it to `utils/`, or to a game model.

## Direction of dependencies

A module may import any layer below its own (not only the next one), and modules of its own layer; never a layer above. Always through `#lib/...` (with the `.js` extension for TypeScript modules), never a relative path across folders:

```
routes
  → components   (session → looks registries; looks → games, ui; games → nothing; ui → nothing)
    → stores
      → services
        → utils
          → constants
            → types
```

- `types/` imports only other types.
- `constants/` imports only types (and other constants).
- `utils/` never imports a service, a store or a component; it may read constants (for example `legal.utils` reads `legal.constants`).
- `services/` never import a store or a component. They may use each other (`squad.service` → `supabase.service`), and they are the only modules that talk to Supabase or Capacitor.
- `stores/` may call a service (`outbox.store` → `squad.service`, `haptics.store` → `haptics.service`) and read another store (`look.store` → `squad.store`, for the squad's look), never a component.
- **Views depend on models, never the reverse.** A game model (`games/`) imports no component, no store and no service: it gets everything through `GameProps` and reports through `onTrial`. Its view in a look creates it and reads its state.
- A view (`looks/<look>/`) never imports a service or `session/`: it gets data and actions through its props from `types/look.ts`. Of the stores it reads only `locale.store`; vibration is set by `ui/HapticsToggle`, which it mounts through `looks/common/DeviceSettings`. It uses `ui/`, `looks/common/`, the game models and its own look's files, never another look's.
- `looks/common/` holds the pieces several looks share that put `ui/` pieces together (which `ui/` may not do): a view's rules, and they never import one look's files (eslint stops it), so a look draws them with its own classes.
- `looks/common/games/` holds the game views every look may register: they import only `looks/game-parts.ts`, the registry of each look's stage and answer, and the game models. A look's `games.ts` may register them; a look's `game-parts.ts` imports only its own stage and answer, so the registry never reaches back to a game view.
- `looks/index.ts` is not a view: it reads `look.store`, so every surface registry built with its `viewsOf` follows the look on screen.
- Only routes and `BlockRunner` reach views, and only through the registry of their surface (`looks/shell.ts`, `pages.ts`, `account.ts`, `athlete.ts`, `coach.ts`, `games.ts`), so each route loads only its own views. Only `BlockRunner` mounts game views and plays a block's haptics; the vibration switch ticks once when it is turned on (`haptics.store`).
- `ui/` components import no other component; they may read `locale.store` and `toast.store`. A rune helper every look shares (`steps.svelte.ts`), or that route panels share (`runner.svelte.ts`), sits beside them under the same rule.

The code follows this today and `eslint.config.js` enforces it, except that only `BlockRunner` mounts game views and vibrates, which the review checks; keep it that way.
