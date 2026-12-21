# Accounts, coaches, athletes and plans: the target model

How people, coaches, squads, programs and plans relate once stage 3 is done. Antonio approved it on 2026-12-16; the reasoning and the Italian version live in the Claude Doc [Tempra, coach, atleti e piani: il modello](https://claude.ai/artifact/4S18WU8Rad3HHr49GrT8bM). This page is the **target**: what is built today is in [`backend/README.md`](./backend/README.md#accounts) and [`PRODUCT.md`](./PRODUCT.md). Where they differ, the code is the truth about today and this page says where it is going. Every PR that moves the code toward it updates this page (it loses what is done, or changes with the decision) and the page of what it built: [`backend/README.md`](./backend/README.md) for a table or an RPC, [`PRODUCT.md`](./PRODUCT.md) for shipped behaviour.

No numbers live here. Each value has one home, named below; a number that is not decided yet is a field of the plan (decision 5, with Enrica).

## Principles

- **Data belongs to the person.** Every result belongs to whoever played it and follows them from coach to coach. Nobody else deletes it, the coach included. The person deletes it by deleting their account.
- **Nothing is deleted automatically** ([`backend/README.md`](./backend/README.md#retention)). A plan's history limit is how far back a person can look, not how much is kept. When the plan grows, older results show again.
- **Every question and every answer is recorded.** Invites, consents, permissions, revocations, coach changes and plan changes all go into an append-only audit log.
- **Plans are versioned and never change.** A new offer is a new version. A person keeps their version until we move them, and the move is recorded.
- **The database decides.** Limits, seats, who sees what and which plan applies are computed by `SECURITY DEFINER` functions, one function per rule. The app never decides them.

## Entities

| Entity               | What it is                                                                                                        | Rules                                                                                                                                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Person               | An account (`auth.users`) with its `profiles` row                                                                 | Can be an athlete, a coach, or both.                                                                                                                                                                                 |
| Coaching link        | Coach and athlete, with a start, an end and an end reason                                                         | At most one active or paused link per athlete. Coach ≠ athlete. Status: active, paused, ended.                                                                                                                       |
| Squad                | A group of one coach, with its program and its code                                                               | One owner (a coach today, an organization later) and optional assistants. An athlete is in at most one squad, a squad of their coach.                                                                                |
| Avulso athlete       | An athlete with a link and no squad (a personal trainer's client)                                                 | Has a whole program of their own on the link.                                                                                                                                                                        |
| Program              | What and how an athlete plays: the fields of `SquadConfig` (`types/config`), defaults in `DEFAULT_SQUAD_CONFIG`   | Set by the coach on the squad, with per-athlete overrides; on the link for an avulso athlete; by the athlete when there is no coach. Validated as `update_squad_config` does, and only within what the plan unlocks. |
| Assistant            | A second coach in a squad (today's second coach)                                                                  | Sees the squad like the owner while its athletes are in it. Pays nothing, brings no plan, and is not the athlete's coach. Avulso athletes have no assistant.                                                         |
| Plan version         | What a plan unlocks: seats, history window, games, grace days                                                     | Immutable. Its limits are columns of the plan version, read by one function.                                                                                                                                         |
| Subscription         | Which plan version a person holds, from where (store, Stripe, a gift) and until when                              | Active, suspended or ended. Written by RevenueCat (G).                                                                                                                                                               |
| Permission           | An athlete lets a coach see more                                                                                  | Earlier history to the new coach; an archive of the results made together to a former coach. Revocable at any time.                                                                                                  |
| Audit log            | One row per question asked or right granted: who, to whom, what, the text shown and its version, the answer, when | Append-only: no update, no delete. What survives an account's deletion is an open question for the lawyer.                                                                                                           |
| Organization (later) | A club or a gym with an institutional plan                                                                        | Assigns coaches and squads and moves athletes between coaches. Today's owner of a squad and holder of a plan must be able to become an organization without a rewrite.                                               |

## Joining a coach

1. **Squad link.** The athlete sees who invites them to which squad and accepts. One link serves many people until the coach revokes it (`INVITE_PATH`, `INVITE_PARAM`).
2. **Invite by handle**, for avulso athletes and clients. The invite shows in the athlete's app, which accepts or declines it. It serves one person.
3. **The seat is taken on accept.** When the coach has no seat left the athlete waits, and the coach frees a seat or moves to a bigger plan.
4. **Earlier history.** On accept the athlete chooses whether the new coach also sees the results from before. Two buttons, none preselected, changeable later from the profile.
5. **Switching.** Accepting while linked to another coach warns the athlete, ends the old link and notifies the old coach. An athlete may leave or switch coach without the coach's permission.

Seats are counted per coach, over every athlete they hold, in a squad or avulso. The count lives in one function and is checked in one trigger. Today these are `coach_seats()` and `coaching_links_seats`. From F the count is the plan version's seat limit, per coach.

## Who sees what

One database rule answers "may this coach see this result", and every read RPC uses it. A coach may see a result when:

- it was played during the athlete's active link with them, or with a squad they assist;
- it was played before the link and the athlete has shared their earlier history;
- the athlete has granted that former coach an archive of the results made together, and has not revoked it.

The athlete sees all of their own results, within their history window. When an athlete leaves, their results leave the squad's ranking.

## The program

- **Squad.** A squad has one program. The coach can override some of its fields for a single athlete; the fields not overridden follow the squad.
- **Avulso athlete.** The program lives on the link and starts from a template of the coach.
- **No coach.** The athlete sets their own program.
- **Fields.** Those of `SquadConfig`, with the allowed values in `config.constants` (`GAME_DURATIONS_S`, `BLOCK_DURATIONS_S`, `ROUNDS`, the difficulty ladder) and, for the named choices, the label maps in `config.utils` (`GAME_ORDER_LABELS`, `BLOCK_MODE_LABELS`). A new field follows [`workflows/add-a-remote-parameter.md`](./workflows/add-a-remote-parameter.md).
- **Game order** (built). `game_order`: the order the coach set, or random for every block; a random block shuffles the list once and keeps that order to its end.
- **Block by time or by rounds** (built, still a proposal to check with Enrica). `block_mode`: by time, the block lasts `block_duration_s` and the games repeat until it ends; by rounds, each game is played `rounds` times and the block ends when the rounds are done.

## Which plan applies

The effective plan is computed **limit by limit**, taking the most generous of three:

- the athlete's own subscription;
- the plan of their current coach;
- the plan of a former coach whose link is still in grace.

We never cancel or pause a payment on our own. On App Store and Google Play only the person can cancel. With Stripe we can pause.

| #   | Athlete's plan | Coach's plan                      | Applies              | The athlete is asked                                                                      |
| --- | -------------- | --------------------------------- | -------------------- | ----------------------------------------------------------------------------------------- |
| 1   | Free           | Free                              | Free                 | Nothing, a notice                                                                         |
| 2   | Free           | Paid                              | The coach's          | Nothing, a notice                                                                         |
| 3   | Own            | Free or worse in every limit      | Their own            | Nothing, a notice                                                                         |
| 4   | Own            | Paid, as good or better in all    | The coach's          | Whether to suspend their own (default: suspend; Stripe pauses, a store link to cancel it) |
| 5   | Own            | Better in some limits, worse else | The best, per limit  | Nothing, a notice listing what the coach adds                                             |
| 6   | Own, suspended | The link ends                     | Their own if resumed | Whether to resume it or stay free                                                         |

## When something ends

- **A link ends** (the coach removes the athlete, the athlete leaves or switches, or the coach deletes their account). The seat frees at once. The athlete keeps the former coach's plan for the plan's grace days, still under "most generous", and then their own plan applies. The former coach stops seeing the athlete.
- **The coach drops to a plan with fewer seats than athletes.** For the grace days nobody leaves and the coach cannot invite. After that the earliest-joined athletes keep the seats. The others become **paused**: the link stays, but the coach neither trains them nor sees their new results until a seat frees or the coach pays again. Paused athletes are notified and free to switch.
- **A squad is deleted.** Its program goes. The results stay with their people, and an athlete who still has the link becomes avulso.

## The coach as an athlete

A coach may have a coach of their own (one or none), in a squad or avulso, and takes a seat in that coach's plan. A coach is never an athlete of themselves: in their own squads they try games in a mode that saves nothing. Their coach plan also counts as their own plan when they train.

## What changes in the merged code

Correction PRs before E (B, C and D built per-squad membership). Every production migration still needs Antonio's yes. Done: the audit log (`audit_log`, [`backend/README.md`](./backend/README.md#audit-log)); the coaching link (`coaching_links`, with `squad_members` for coaches only and removal ending the link with its grace; [`backend/README.md`](./backend/README.md#squads-and-accounts)); seats per coach (`coach_seats()`, checked on the links); joining as an explicit accept that ends the previous link, asks about earlier results and waits when the coach is full (`coaching_waits`), with `my_coach`, `share_history` and `leave_coach` for the athlete; invites by handle, into a squad or with none (`coach_invites`, `my_athletes`); results of the person (`results.squad_id` optional, `results.link_id`, the coach deletes only results without an account, `squad_progress` counts names only); one visibility rule (`may_see_result`, [`backend/README.md`](./backend/README.md#who-sees-a-persons-results)) used by every read of results, without the archive yet; the program per athlete on the link (`program`, `set_athlete_program`, read through `get_squad`).

1. **The archive permission**: an athlete grants a former coach the results made together, and revokes it; the visibility rule gains its third case then.
2. **Playing without a squad**: an avulso athlete plays their program (`my_program`) and sends results with no code (`submit_result` already takes none).
3. **The coach's template**: the program an avulso athlete starts from; today the default.

Outside accounts, a small PR of its own: game order and block by rounds.

## E, F and G against this model

- **E (today's squads to accounts).** A claim the coach confirms moves the results to the account and opens a link with the squad's owner. The link takes a seat, or waits when there is none. An athlete already linked to another coach chooses. Every claim is logged.
- **F (plans).** Plan versions, subscriptions to a version, and one entitlement function covering own, coach and grace. It sets the seats per coach, the unlocked games, the history window (applied on reads only), the grace and the pausing, and drives the notices of the table above.
- **G (payments).** RevenueCat writes subscriptions. Case 4 pauses through Stripe or links to the store's subscription page, and case 6 offers to resume. Every change is logged.

## Open

- Plan values (decision 5, with Enrica), the grace days included.
- Under 14s (decision 7, with the lawyer): who grants permissions for a minor.
- The audit log after an account is deleted (the lawyer).
- The organization layer.
- The date after which accounts are required (decision 8).
