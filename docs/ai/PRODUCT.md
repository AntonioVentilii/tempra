# Product

Living description of what Tempra does today. Change it in the same PR as the behaviour.

## Purpose

Athletes rest between sets for one to four minutes. Tempra fills that window with short cognitive tasks under fatigue (inhibition, working memory, attention, processing speed), so the brain trains to stay sharp when the body is loaded and the stress carries over to competition. The coach controls how hard and how long from their own phone, during the session, and follows every athlete live and over time.

## Surfaces

The same SvelteKit static build ships three ways: the website at https://tempra.training, an Android app and an iOS app (Capacitor shells in `android/` and `ios/`, `appId` `dev.ventilii.tempra`). All three talk to the same Supabase project; a squad created on one surface is visible on the others.

## Actors

- **Coach**: creates a squad at `/coach`, gets a six-character code and a coach link (`/coach?code=…&key=…`). Publishes parameters; follows the roster live; reads each athlete's history. The coach key is all the creator of that squad has: losing the link means creating a new one, unless another coach joined with an account. Signed in, a coach creates a squad of their own instead: no coach link, the account opens it on any device, and `/coach` lists their squads.
- **Athlete**: joins at `/athlete` with the squad code and a display name (no account). The device remembers squad and name. Starts recovery blocks; sees own history on the device.

Accounts are optional and not in the menu yet, and there are no payments: anyone with the code can play, anyone with the coach link can coach. Everything is cached on the device (squad, config, own results, pending uploads), so a reload or a signal gap does not lose work.

## Remote parameters (`SquadConfig`)

| Parameter          | Values                      | Effect                                                                                                                                                                                                      |
| ------------------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `difficulty`       | 1 to 5                      | Selects a value from each game's five-entry ladder (stimulus windows, interference, N, grid).                                                                                                               |
| `games`            | subset of the six game keys | Rotation order inside a block; at least one.                                                                                                                                                                |
| `game_order`       | `set`, `random`             | The games in the list's order, or shuffled once at the start of every block; the block keeps that order to its end.                                                                                         |
| `block_mode`       | `time`, `rounds`            | How a block ends: by time when `block_duration_s` is up, by rounds when every game has been played `rounds` times. The coach's form shows the control of the mode chosen.                                   |
| `block_duration_s` | 60, 90, 120, 180, 240       | Length of one recovery block, by time only.                                                                                                                                                                 |
| `rounds`           | 1 to 5                      | By rounds only: how many times each game is played, each for its full `game_duration_s`. The athlete home shows the length that makes (games and their 1.5 s pauses).                                       |
| `game_duration_s`  | 20, 30, 45, 60              | Slot per game inside the block (last slot shrinks to fit, never below 8 s).                                                                                                                                 |
| `time_pressure`    | boolean                     | Stroop, Flanker and Arithmetic give each trial a time limit with a bar, and expiry counts as an error. N-back shows the bar of the time a letter always has; Go / No-Go and Trail do not change.            |
| `distractors`      | boolean                     | Random colour flashes and blobs that come and go over the stage while a game runs.                                                                                                                          |
| `penalty_on_error` | boolean                     | Errors subtract 5 points (otherwise they only add nothing).                                                                                                                                                 |
| `auto_adapt`       | boolean                     | Per athlete and device: accuracy ≥ 90% raises the next block's level, < 60% lowers it.                                                                                                                      |
| `message`          | text, up to 120 chars       | Shown on the athlete's home card.                                                                                                                                                                           |
| `look`             | an id in `LOOKS`            | The look the squad's athletes start from until they pick their own. Kept out of the database default: a new squad starts from the app's default look; the coach's first publish keeps the look then chosen. |

Defaults: difficulty 3, all six games in the list's order, by time, 90 s block (2 rounds when switched to rounds), 30 s per game, time pressure on, distractors off, penalty on, auto-adapt off.

## Games

| Key       | Name       | Rule                               | Ladder (level 1 → 5)                                                                                    |
| --------- | ---------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `stroop`  | Stroop     | Tap the ink colour, not the word.  | Window 2500 → 1000 ms; congruent 60% → 20%; from level 4 each button names another colour               |
| `gonogo`  | Go / No-Go | Tap GO, never NO.                  | Shown 900 → 400 ms; no-go 20% → 40%; from level 4 half the no-go are green with a NO label              |
| `nback`   | N-back     | Match if the letter equals N back. | N 1,1,2,2,3; stimulus 2000 → 1000 ms                                                                    |
| `flanker` | Flanker    | Direction of the centre arrow.     | Window 2000 → 800 ms; incongruent 50% → 80%; 3 → 7 arrows                                               |
| `math`    | Arithmetic | Pick the result among four.        | Operands up to 10 → 200; × from level 3; window 7 → 3 s; wrong answers no further than ten from level 4 |
| `trail`   | Trail      | Tap numbers in ascending order.    | 9 → 25 numbers; from level 4 the grid reshuffles after each correct tap                                 |

## A block

1. Athlete taps start. The block clock counts down; the progress bar fills. The device announces "in a block" (and the current game) on the squad channel.
2. For each slot: 1.5 s interstitial with the game's name and rule, then the game runs for the slot length.
3. Points: 10 per correct trial, minus 5 per error when the penalty is on, never below zero per game.
4. By time, when under 3 s remain no new slot starts; the block ends. By rounds, it ends when the last game of the last round does, and its clock counts down the length the rounds make. Aborting discards the block.
5. Haptics: a light tick on a correct tap, a stronger one on any error (a wrong tap or a missed trial), a distinct pattern when the block ends. Nothing on a correct withhold, since no tap happened. The Abort button ticks too. The apps use the phone's haptics; the website uses the browser's vibration API where one exists, so iOS Safari stays silent. The Vibration switch in the footer turns all of it off on that device: it is on by default, remembered on the device, and hidden where the browser cannot vibrate.
6. Summary: points, accuracy, mean reaction time (correct trials only), Tempra index = round((0.6 · accuracy + 0.4 · speed) · 100 · (0.8 + 0.08 · difficulty)) where speed maps mean RT from 2200 ms (0) to 400 ms (1), 0.5 when no RT exists. A verdict line keys off accuracy (≥ 90%, ≥ 60%, below).
7. The result is stored on the device and sent to the squad (`submit_result`), then signalled on the channel so the coach's roster reads it at once. If the send fails it goes into an outbox and is retried on reload and when the device comes back online; a badge on the home card shows how many are pending. A result for a squad the coach has deleted is dropped, since it can never arrive.

## Coach panel

- Squad card: code, name, live badge (real time or 10 s poll), last publish time, copy athlete link, copy coach link, leave.
- **Invite**: the athletes' link (`/join?invite=…`), also as a QR code, copied or revoked (a new one can be made at once); valid until revoked, and only in a squad with an owner, who becomes the coach of whoever joins (a squad without owner takes athletes by its code). Whoever opens it signs in, chooses a name if they have none, sees who invites them and, if they train with another coach, that joining ends it; they join with one of two answers, none chosen for them: whether the new coach also sees their earlier results. In at once while the squad's owner has a free seat, otherwise they wait and a coach lets them in once a seat frees, or says no. Joining another squad of the same coach only moves them. Under the athletes' link a coach also invites one person by handle; the invite shows in that person's profile, where they accept it (with the same answer) or decline it, and the coach sees who has not answered and can take the invite back. The owner also makes a coach's link, which lets one person in as a coach and then stops working. The squad code keeps working for athletes without an account.
- **In the squad**: the members with an account (name, role, owner), the athlete seats taken out of the owner's seats, counted over all their athletes, in any squad of theirs or in none (the same number for every coach until the plans decide), the athletes waiting for a seat, let in once one is free or declined, and those who left or moved to another coach in the last weeks (their grace). Any coach removes an athlete after a browser confirm: their link with the coach ends, the seat frees up, their results stay theirs. A second coach does everything a coach does except deleting the squad and inviting or removing coaches, which are the owner's alone (the key's, for a squad without owner).
- **Without a squad** (signed in, on `/coach` beside the squads): the coach's athletes with no squad (avulso, such as a personal trainer's clients), invited by handle, with the seats, the unanswered invites, those waiting for a seat, and removing one after a confirm (their results stay theirs).
- **One athlete's program**: from the members of a squad (an athlete's "Programma") or from the athletes without a squad, the coach opens that athlete's program on the same form as the squad's and saves it; only the fields that differ are kept, so the rest follows the squad (or the basic program, without a squad), and a button goes back to it. The athlete in a squad plays it from then on, with no change on their side.
- **Roster**: one row per athlete, live first (a look may order it otherwise: Sprint ranks it by the latest index, athletes without a block last, and draws the same squad as runners on a track above the ranking). Status badge: in a block (with the game), online, offline. Blocks played and last index; mean accuracy, last block time and the sparkline of the last twelve indices show on the row or once the athlete is opened, as the look draws them. Sprint also draws a trend arrow (last three blocks vs the three before, ±3 points). Athletes who joined but never played appear as soon as they are online.
- **Whose results**: the roster and the results hold the names sent without an account and, of the athletes with an account linked to the squad's coach, what the coach may see: the blocks played while the coach trains them, and the earlier ones only if the athlete shares them. Once an athlete leaves, their results leave the roster.
- **Athlete history**: tap a roster row for the list of their blocks, among the latest 1000 of the squad. A button deletes the results that name sent without an account, after a browser confirm; results sent with an account are the person's and stay.
- Config form: all parameters above; Publish writes them in one call and athletes receive them within a second.
- Latest squad blocks: the fifteen most recent results across athletes, with index badge (green ≥ 75, amber ≥ 50, red below).
- **Delete the squad** (owner only): after a browser confirm, removes the squad, its config and the results sent there without an account on the server (results sent with an account stay with their people, without the squad) and clears the coach session on the device. The code stops working; athletes keep only what their own device cached.

## Copy

Short by design: the athlete home shows level, block length, the coach's message and the live badge (and, in every look but Essenziale, how many games); time pressure, last update and how a block works sit behind an "i". Essenziale's landing folds "how it works" and the games list; the other looks show them open. Coach toggle hints and the live hint are behind an "i" too. Game rules on the 1.5 s interstitial are a few words each.

## Offline

A service worker caches the app shell and assets at install, so the app opens without signal; the athlete plays with the last config the device saw and results queue in the outbox. API calls are never cached.

## Look

Essenziale, since 2026-12-13: one thing on screen at a time, a chalk ground with black ink, huge upright condensed type and numbers, one black action bar at the bottom of a screen, volt only as a small mark (the dot before the coach's message, the pulse of an athlete in a block). The games show the stimulus alone and the answers as full colour zones under the thumb. The site and the apps' status bar follow the chalk; the web icons and the link previews keep the brand's asphalt and volt. Looks are swappable (`docs/ai/frontend/README.md` § Looks): Essenziale replaced the first, track-and-field look, and other looks can be added without touching what the app does.

Each device wears one look. Nobody chooses up front: everyone starts from the default, an athlete from the look their coach set for the squad (`look` in the parameters). After a first use (an athlete's first block, a coach's first visit with a squad) the app asks once, "Ti piace così?", listing every look with a line about it; keeping it saves nothing, so the device still follows the squad's look. The footer's picker changes it any time and the device remembers it. A change never lands in the middle of a block: it waits for the block's end. Only the surface changes: games, scores and the index are the same in every look, and the coach sees the same numbers. See `docs/ai/frontend/README.md` § Design tokens.

Gioco's rewards (level, XP, record, the streak of days) count every block, and only the streak can fall, after a day without one: they reward what an athlete has done in all, while the index, its trend and the means show their form now, over the latest blocks. The server keeps them up to date with every block it stores, so reading them stays cheap after years. The coach reads each name's totals in their squad (`athlete_totals`). An athlete signed in reads their own progress, over every squad they play in and on any device (`my_progress`); their results carry their account, and they go with it if the account is deleted. Without an account the device keeps its own count by squad and name, block after block, past the history it keeps, so another spelling of the name starts again from zero, and a new squad starts from the blocks of that name the device still has. Each result is counted once (a second send of the same block is stored once) and a score is never below zero. A coach deleting results takes them off the roster, not off the person's own progress.

## Privacy

`/privacy` (linked from the footer and from the athlete join form) leads with one line, then folds each topic in a `<details>`: what is collected (display name, block results, squad name, a random per-browser id kept in localStorage and sent only over presence, never written to the database), who sees it, where it lives (Supabase in Zurich, GitHub Pages, the device), how long it is kept, how minors use the app and how to have data deleted. The join form says a name or nickname is enough. A button erases everything Tempra saved on the device except the language, after a confirm. Results sent with an account are the person's and stay while the account does; results sent with a name only stay until the coach deletes them or someone asks. They never expire by themselves (see backend README § Retention); only usage statistics expire, after 13 months. Fonts are self-hosted, so no third party sees visitors beyond hosting and Supabase. Erasing the device also deletes the usage statistics it sent. Placeholders in square brackets (legal basis, role of the club) are open decisions for the owner; the operator and the contact come from `legal.constants.ts`, and until both are set `/privacy` and `/terms` show a draft notice.

`/terms` (linked from the footer) follows the same folded layout: the service, fair use, user content, reports, health and safety (not a medical device, flashes in the visual distractors), availability, liability, code and brand, governing law. The Report link in the footer lands on the reports section, which stays open.

## Usage statistics

Tempra always measures how it is used: there is no consent card and no switch to turn it off. The privacy page says what is collected and why (legitimate interest), and its button that erases the device also deletes on the server what that device sent.

What is measured: the app opening (and from where: home, athlete, coach, a language share link, another page), a squad created, restored or deleted, a squad joined or left, coach parameters published (which changed, level, block length, number of games), a block started (its setup), finished or aborted (seconds played, the game in progress), an athlete's history opened or deleted by the coach, a language, vibration or look change, the offer of the looks and its answer, the look a coach sets for the squad. Each event carries a random install id, a random id of the visit, the role and squad code of the page in use, the look, language, platform, app version and screen class (phone, tablet, desktop). Never names, the coach's message or scores. Events are kept 13 months; monthly totals without the install id stay. How to query them: backend README § Analytics.

## Languages

Italian (default), English and Brazilian Portuguese (pt-BR, also served to any other Portuguese browser). The first visit follows the browser languages in order of preference, falling back to Italian; the language picker in the footer switches language and the choice is remembered on the device. Each language also has a share address, `/it`, `/en` and `/pt-br`: a link to it shows a preview (title, description, image) in that language, and opening it saves that language on the device and lands on the home. The bare `tempra.training` previews in Italian.

## Not in the product (yet)

Accounts are half built (stage 3, plan: https://claude.ai/artifact/13grGUmu6VGzGEA4pDCjEB). The goal: every person signs in (Apple, Google, an e-mail code, passkeys), coaches invite athletes up to their plan, coaches pay through the stores or the web. What works today, reached by its address: `/account` signs in (e-mail code or Google, in the Android and iOS apps through the phone's own Google sign-in; Apple coming soon), keeps a profile (a unique handle, a name), lists the ways into the account under Connections (the same address ties itself, another one is tied there) and deletes the account for good after the browser's confirm (login, profile, squad memberships, the results sent signed in and the progress, and the squads the person owns, with the results sent there without an account; the signed-in device forgets the session). The privacy page covers accounts, with the points the lawyer still has to confirm marked in the copy; `/account` joins the menu when Antonio turns on `ACCOUNTS_LEGAL.inMenu` after the lawyer's OK, and the guardian rule for minors waits in `ACCOUNTS_LEGAL.guardianUnderAge` (decision 7). Usage statistics go out without the session, so they never carry the account. A signed-in coach owns the squads they create and finds them at `/coach`, and invites athletes by link or by handle and other coaches by link (see Coach panel); results and progress follow a signed-in athlete (Rewards above); moving today's squads and names to accounts comes next. Not yet: payments, audio distractors, export of results, push notifications, signed store builds.
