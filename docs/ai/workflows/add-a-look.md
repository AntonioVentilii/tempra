# Add a look

Title: `feat(looks): <look> <part>` (for example `feat(looks): Essenziale games`). A look can land in several PRs, one per part (games, athlete screens, coach screens, shell and pages), each reviewable and mergeable in any order: until it becomes the default, a look shows only in the dev preview.

A look changes how Tempra looks, never what it does. No PR of a look touches a game model, a route's logic, a store, a service or scoring; if a view needs data it does not get, extend its props in `src/lib/types/look.ts` and pass it from the route, in its own PR when other looks need it too.

1. **Read** [`../frontend/README.md`](../frontend/README.md#looks) and the contract, `src/lib/types/look.ts`: every view, the props it gets, the hooks every look keeps.
2. **Register the id** in `LOOKS` (`src/lib/constants/looks.constants.ts`), once, in the first PR of the look.
3. **Tokens.** Add a `[data-look='<id>']` block to `src/app.css` that sets every colour token of the base block (the typefaces are shared in `:root`; override them only for a look that uses others), plus its `prefers-color-scheme: light` variant if the look has one. Do not touch the `@theme inline` bridge: it already turns the tokens into Tailwind utilities for every look. Fonts go in `static/fonts` with their licence and an `@font-face`, never from a CDN.
4. **Views.** Create `src/lib/components/looks/<id>/` with the views the look redraws, each taking its props type from the contract (`let { ... }: RosterProps = $props();`). Game views go in `games/`: take `GameProps`, create the game's model with `untrack(() => props)`, `onMount(game.start)`, and draw from the model's state and actions only. Pieces only this look uses stay in its folder, in `ui/` when more than one of its views needs them (one piece, imported by every part, never a copy per part); use `src/lib/components/ui/` and the primitives of `src/app.css` where they fit.
5. **Keep the hooks:** the `data-tid` attributes of the base look, `data-stim` on a game's stimulus, `data-answer` on every answer, `data-kpi-value` on a KPI's number, the accessible names, real buttons and links, labelled inputs. The e2e specs select only by these, so they pass unchanged on every look.
6. **Register the views:** a look that lands in several PRs keeps one file per part in its folder (for Essenziale: `games/index.ts`, `athlete.ts`, `coach.ts`, `shell.ts`, each typed to the views of its part), created empty by a first scaffold PR together with the id and the tokens, so the part PRs never edit the same lines. Either way `src/lib/components/looks/<id>/index.ts` exports a `PartialLookViews` with what the look provides, and `LOOK_VIEWS` in `src/lib/components/looks/index.ts` gets one line for it. Whatever a look leaves out comes from the default look.
7. **Preview** with `npm run dev` and `http://localhost:5173/?look=<id>`: the look stays until the next reload. Check every view it adds at 390px, in light and dark, with reduced motion.
8. **Values of the game stay the game's.** The Stroop inks come from `STROOP_INKS`; if a look needs another set (darker inks on a light ground), add it next to them in `src/lib/constants/stroop.constants.ts` and keep the e2e colour check reading them from there.
9. **Gates:** run the five gates in `AGENTS.md` section 2. The e2e specs run on the default look; run them once with the look as default locally (change `DEFAULT_LOOK`, do not commit it) to prove the hooks.

## Making a look the default

One small PR of its own, once the look provides every view (TypeScript fails until it does, since the default look must be a complete `LookViews`):

1. Set `DEFAULT_LOOK` in `src/lib/constants/looks.constants.ts`; `app.html` and the layout follow by themselves.
2. Retire the look it replaces, if the owner says so: its folder, its line in `LOOK_VIEWS`, its id in `LOOKS` and its token block.
3. Update `theme-color` in `src/app.html` and the status bar and splash in `capacitor.config.ts` (both protected: the task must name them), `PRODUCT.md` and the pages of `docs/ai/` that describe the look.
