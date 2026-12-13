# Add a game

Title: `feat(games): add <name>`. One game per PR.

1. **Read the contract** in [`../frontend/README.md`](../frontend/README.md#the-game-contract) and copy the shape of an existing game of the same kind (`Flanker` for a two-button choice, `Stroop` for four answers, `NBack` for a withhold, `GoNoGo` or `Trail` for a cycle of their own).
2. **Write the model, `src/lib/components/games/<Name>.model.svelte.ts`.** A class built from `GameProps` that implements `GameModel`; a choice game extends `TrialLoop` and gives it `next`, `judge`, `deadlineMs`, `timerMs` and `gapMs`. Every tuning value is a five-entry ladder at the top, read with `ladder(...)`; every rule (what counts as right, when a trial expires) is here, never in a view. Report `rt_ms` only for correct taps. Values that belong to the game, like the Stroop inks, go in `src/lib/constants/<name>.constants.ts`.
3. **Test the model** in `src/tests/<name>.test.ts` with `src/tests/game-harness.ts`: trials, deadlines, answers, reaction times.
4. **Write the view in the default look, `src/lib/components/looks/<default>/games/<Name>.svelte`.** It takes `GameProps`, creates the model with `untrack`, runs it with `onMount(game.start)` and only draws: `data-stim` on the stimulus, `data-answer` on every answer, `TrialTimer` from `timerMs` and `trialId`. Use `.stim`, `.answers`, `.btn` from `src/app.css`; no new class unless none fits. Other looks may add their own view later; until then they show the default one.
5. **Register it** in one go: the key in `GAME_KEYS` (`src/lib/types/config.ts`), the view in the default look's `games` (`src/lib/components/looks/<default>/index.ts`). TypeScript then fails anywhere a `Record<GameKey, ...>` misses it.
6. **Copy:** `game.<key>.name`, `game.<key>.hint` and `game.<key>.about` in every catalog under `src/lib/constants/messages/` (see [`add-copy-or-a-locale.md`](./add-copy-or-a-locale.md)). Buttons that abbreviate a word get their own `.short` key.
7. **Defaults:** decide with the owner whether the game joins `DEFAULT_SQUAD_CONFIG.games`. If it does, that is also a new migration for `default_squad_config()` ([`change-the-schema.md`](./change-the-schema.md)), and the e2e mock's `defaultConfig`.
8. **Docs:** the game and its ladder in [`../PRODUCT.md`](../PRODUCT.md); a new shared piece in [`../reusability.md`](../reusability.md).
9. **Check at 390px** on the athlete screen, then run the gates in `AGENTS.md` section 2. An e2e spec for the game is welcome when it has a tap flow Stroop's spec does not cover.
