# Backend (Supabase)

Project `tempra`, ref `znhomweyvdkkhvgcnvdc`, region eu-central-2, organisation "AntonioVentilii's Org". The browser talks to it directly with the publishable key in `src/lib/constants/supabase.constants.ts`. There is no server of our own and no auth: identity is "I hold the squad code" (athlete) or "I hold the coach key" (coach).

## Tables

| Table               | Purpose                                                                              | RLS                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `squads`            | id, code (unique, 6 chars), name, coach_key                                          | Enabled, no policies: reachable only through RPCs.                                                         |
| `squad_config`      | squad_id, code, config jsonb, updated_at                                             | Enabled, no policies, no grants: read through `get_squad`, pushed by the `squad_config_broadcast` trigger. |
| `results`           | one row per completed block                                                          | Enabled, no policies: insert and read via RPCs.                                                            |
| `profiles`          | user_id (Supabase Auth), handle (unique, `HANDLE_PATTERN`), display_name, birth_year | Enabled, no policies: read and written via `my_profile` / `save_profile`, for the signed-in user only.     |
| `profiles`          | user_id (Supabase Auth), handle (unique, `HANDLE_PATTERN`), display_name, birth_year | Enabled, no policies: read and written via `my_profile` / `save_profile`, for the signed-in user only.     |
| `analytics_events`  | one product analytics event (see [Analytics](#analytics))                            | Enabled, no policies, no grants: written via `track_events`, read only from the SQL editor.                |
| `analytics_monthly` | anonymous monthly totals of the events, without install id                           | Enabled, no policies, no grants: written by the nightly job.                                               |

The coach key never leaves Postgres except once, in the `create_squad` response. No table is readable with the publishable key alone: every read takes a squad code (or the coach key) through an RPC.

## RPC surface (all `SECURITY DEFINER`; who may call each is in its row: `anon` unless it says `authenticated`)

| Function                                                                                                                       | Who                              | Does                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `create_squad(p_name)`                                                                                                         | coach                            | New code (unambiguous alphabet, no 0/O/1/I), random key (`extensions.gen_random_bytes`), default config. Returns code, coach_key, config.                                                                                                                                                                                                             |
| `get_squad(p_code)`                                                                                                            | anyone                           | code, name, config, updated_at. No key.                                                                                                                                                                                                                                                                                                               |
| `update_squad_config(p_code, p_coach_key, p_config)`                                                                           | coach                            | Rejects a non-object config, verifies the key, replaces the config, bumps `updated_at`.                                                                                                                                                                                                                                                               |
| `submit_result(p_code, p_athlete, p_game, p_difficulty, p_score, p_accuracy, p_mean_rt_ms, p_trials, p_duration_ms, p_params)` | athlete                          | Inserts a result for an existing squad; refuses a score below zero. `p_game` is `'block'` for a whole block; `p_params` carries `at` (the device's time of the block), `index`, `games`, `per_game`. A second send with the same athlete and `at` stores nothing and answers the first row's id (`results_once_idx`), so the outbox can retry safely. |
| `list_results(p_code, p_coach_key, p_limit)`                                                                                   | coach                            | Verifies the key, newest first, max 1000.                                                                                                                                                                                                                                                                                                             |
| `athlete_totals(p_code, p_coach_key)`                                                                                          | coach                            | Verifies the coach key, then returns one row per athlete over every result of the squad: XP (sum of scores) and block count. The coach's level and block count read it, so they never fall as the squad outgrows `list_results`' 1000 rows.                                                                                                           |
| `my_profile()`                                                                                                                 | signed in (`authenticated` only) | The caller's profile, or no row before they choose a handle.                                                                                                                                                                                                                                                                                          |
| `save_profile(p_handle, p_display_name, p_birth_year)`                                                                         | signed in (`authenticated` only) | Creates or updates the caller's profile; the table refuses a handle of the wrong shape, and another user's comes back as `handle taken`.                                                                                                                                                                                                              |
| `delete_athlete_results(p_code, p_coach_key, p_athlete)`                                                                       | coach                            | Verifies the key, deletes every result of that athlete name in the squad, returns how many.                                                                                                                                                                                                                                                           |
| `delete_squad(p_code, p_coach_key)`                                                                                            | coach                            | Verifies the key and deletes the squad; `squad_config` and `results` go with it (`on delete cascade`).                                                                                                                                                                                                                                                |
| `track_events(p_events)`                                                                                                       | anyone                           | Inserts up to 50 analytics events per call, `on conflict (id) do nothing`; a malformed event is skipped alone. Returns how many landed.                                                                                                                                                                                                               |
| `forget_analytics(p_install_id)`                                                                                               | anyone                           | Deletes every event of that install id (the device erased from `/privacy`). Returns how many.                                                                                                                                                                                                                                                         |

Validation lives in the functions (name lengths, unknown squad, unauthorized). The client surfaces failures as toasts and never retries blindly. The one exception is `unknown squad` in `flushOutbox`: the coach deleted the squad, so the queued result is dropped instead of retried forever.

## Retention

Results never expire by themselves: history stays until the coach deletes it (`delete_athlete_results`, `delete_squad`) or someone asks, because following an athlete over the years is the product. Any automatic deletion of results, including a shorter history as a plan limit later, must change the privacy copy (`privacy.keep.text`) in the same PR.

The one automatic deletion is for analytics events, approved by Antonio on 2026-12-13: the pg_cron job `analytics-nightly` (03:17 UTC) runs `analytics_nightly()`, which refreshes the monthly totals of this month and the last one in `analytics_monthly`, then deletes events older than 13 months. The totals, without install id, are kept. The privacy copy says so (`privacy.analytics.4`). With no accounts, a squad whose coach link is lost has no one left who can delete it, so a request for it is handled by hand on the project.

## Analytics

Product analytics, always on: no consent card and no switch, by Antonio's decision of 2026-12-13; the privacy page says what is collected, on legitimate interest. The catalog of events and their props is `ANALYTICS_EVENTS` and `AnalyticsEventProps` in `src/lib/constants/analytics.constants.ts`; `track(name, props)` in `analytics.service.ts` adds the context: a random install id made only for analytics (not the presence `deviceId`), a session id per app load, role and squad code of the page in use, look, locale, platform, app version, screen class. Props are closed values only, never names or free text; block scores stay in `results`. Events queue on the device (`tempra.analytics.queue`, at most 500) and go out in batches of 50 every 30 s, when the app goes to the background and when it comes back online. "Erase this device's data" on `/privacy` drops the queue and the install id and calls `forget_analytics`; an erasure that cannot reach the server is kept and retried on every flush.

The table accepts only the catalog's event names (constraint `analytics_events_name_known`, which mirrors `ANALYTICS_EVENTS`) and props made of closed values (`analytics_props_closed`: numbers, flags, keys of up to 24 letters, digits, `_` or `-`, lists of them), so free text cannot be stored even by a hand-made call. **A new event** goes into `ANALYTICS_EVENTS` and into a migration that drops and re-adds that constraint with the new name, in the same PR; until then `track_events` drops it.

Read them from the Supabase SQL editor (or any session with the Supabase connector), never from the browser. Ready-made views, all `security_invoker` and without grants:

| View                       | Answers                                                                           |
| -------------------------- | --------------------------------------------------------------------------------- |
| `analytics_user_types`     | Installs active in the last 30 days, by role, platform, locale and screen class.  |
| `analytics_looks_in_use`   | The latest look seen on each install active in the last 30 days, counted by look. |
| `analytics_look_changes`   | Look changes per day: from, to, and where (offer, button, settings). Stage 2.     |
| `analytics_look_offers`    | The "do you like it?" offer per look: shown, kept, changed. Stage 2.              |
| `analytics_activity`       | Per day: blocks started, finished and aborted, active squads, active installs.    |
| `analytics_block_setups`   | Blocks started per setup (level, durations, games, time pressure, distractors).   |
| `analytics_config_changes` | How often each coach parameter was changed in a publish.                          |

For example `select * from analytics_activity order by day desc limit 30;`. Numbers cover only the people who said yes, and anyone with the publishable key can send events, so read them with that in mind.

## Realtime

One channel per squad, `squad:<code>` (`src/lib/services/realtime.service.ts`), carries three things. The topic is public: any client holding the code can join it and send any event. So every broadcast on it is a signal: the listener ignores its payload and reads again through an RPC, and no broadcast carries anything about an athlete.

- A `config` signal (coach → athletes) sent by the database: the `squad_config_broadcast` trigger calls `broadcast_squad_config()`, which runs `realtime.send` on the public topic `squad:<code>` after every `update_squad_config`. It carries only `updated_at`, which no client reads, never the config: on a public topic any client holding the code can send the same event, so athletes take it as "read it again" and call `get_squad`. A forged signal costs one read and changes nothing. The table itself needs no grant. The event name and the topic mirror `CONFIG_EVENT` and the channel name in `realtime.service.ts`: change them together. Until 2026-12 this was `postgres_changes`, which needed an open `select` on the table and let anyone list every squad's config.
- Presence: every device tracks `{ role, name, status, game, since }` under a stable per-device key (`athlete:<deviceId>` / `coach:<deviceId>`), so the coach's roster shows who is online and who is in a block, live.
- A `result` signal (athlete → coach) right after `submit_result`, empty: the coach answers it with `list_results`, so the panel refreshes without waiting for the poll. Until 2026-12 it carried the athlete's name, index and score, which every device on the squad topic could read.

Fallbacks: athletes poll `get_squad` every 20 s, the coach polls `get_squad` + `list_results` every 10 s. Broadcast and presence are skipped while the socket is not `SUBSCRIBED`; nothing is lost because the poll catches up. Results that fail to submit sit in a localStorage outbox (`outbox.store.ts`) and are retried on load and on the `online` event.

## Changing the schema

Step by step, including a new RPC and a new `SquadConfig` field: [`../workflows/change-the-schema.md`](../workflows/change-the-schema.md) and [`../workflows/add-a-remote-parameter.md`](../workflows/add-a-remote-parameter.md). `normaliseConfig` in `squad.service.ts` merges defaults over stored JSON, so older rows keep working.

## Accounts

Supabase Auth signs people in (stage 3; plan in `docs/ai/PRODUCT.md` § Not in the product). The app keeps the session on the device and refreshes it (`supabase.service`, PKCE for providers). Today: the e-mail code and the Apple and Google providers, configured in the Supabase dashboard (e-mail template with `{{ .Token }}`, redirect URLs, provider keys, SMTP); a profile per user. Squads, results and progress still go by code and name until PRs B to E move them to the user.

## Keys

- Publishable key (`sb_publishable_…`): in the repo, public by design, protected by RLS and RPC checks.
- Legacy anon JWT: exists, unused; prefer the publishable key.
- Service role: never in this repo, never in CI.
