# MovesBook — PRD (v1 rebuild)

## Problem

A breaker's training lives in notes apps, camera rolls and memory. None of it talks to each other, none of it understands breaking, and none of it can answer the only question that matters: **am I better than I was in January?**

## Product thesis

A **mirror, not a coach**. The app holds what the dancer writes — moves, combos, battles, words — and reflects it back without sugar. Neglect a move and its level fades. No streaks, no shame, no generated moves.

## Primary user

A breaking dancer training 3–6 times a week, with 30–300 moves across toprock, footwork, power, freezes and drops, preparing for jams, with no coach and no system.

## Jobs to be done

1. **Don't lose a move.** Capture a move once, find it in two seconds, keep its history.
2. **Know what I own.** A trustworthy level per move that decays honestly.
3. **Log the session in seconds.** Training, battle, conditioning, rest — all first-class.
4. **Walk into the jam prepared.** Rounds planned, tension arc visible, rivals understood.
5. **See progress over months.** Written monthly narrative, stance radar over time.

## Success metrics

| Metric | Target | Instrumentation |
| --- | --- | --- |
| Time to log a session (median) | < 20s | Machine `session-log` timestamps (local) |
| Moves with a level after 2 weeks | ≥ 15 | Local book projection |
| Weekly retention of logging | ≥ 4 sessions/week | Session count |
| Search success (result opened) | ≥ 80% of queries | Search machine `executing` |
| Decay surprise | 0 — user can always explain a lost point | GAP + move detail copy |

## Scope (v1)

In: onboarding, home/day view, vocabulary CRUD, 10-stage execution with decay, sets, drill, tabata, spar, battle plan + arc, battle prep, freestyle + trust mode, breakers, sessions, notes, habits, goals, injuries, history, GAP, stance radar, reports, global search, themes/accent, export/import, sample data, local-first sync, agent catalog.

Out of scope (explicit): payments, real auth provider, camera/replay capture, video hosting, social feed, sharing to camera roll, multi-device conflict UI, native push reminders, i18n runtime (English v1; copy is centralised).

## Interaction and state specification

The interaction contract is the machine catalog. Each surface's states, events and invariants are defined in `packages/core/src/machines/*` and listed in `docs/state-machines.md`.

Acceptance criteria include, verbatim:

- A second `SAVE` while `saving` must not produce a second write or a second spinner.
- A `rest` log must never carry moves or reps.
- Trust Mode must not render the prepared list until `REVEAL`.
- Search focus must not wrap at either end.
- A session date can never be later than the adapter's today, at the machine or at the store.
- GAP must show the effective (decayed) level and the lost points, never the stored level alone.

## UX acceptance

- Every interactive surface exposes default, active and disabled states; pressables have a visible pressed state.
- All motion honours reduced motion (Settings or OS).
- Empty states are informative, never cute: they state the next action and the reason.
- Numbers are honest: full precision in detail, rounded in lists, `—` instead of fake zeros.

## DX acceptance

- Strict TypeScript across app and API; no `any` in domain or contracts.
- `bun run typecheck` and `bun run test` are the gate.
- A new machine is added in four places: machine file, spec, catalog, test.
- A new token step requires an ADR.

## AX acceptance

- `GET /agent/machines` returns every machine with states, events and invariants.
- `POST /agent/move/validate` returns structured, path-tagged issues.
- Sync is idempotent by `clientId`; pull is cursor-based.
- Reports are deterministic functions, so an agent and the UI can never disagree.

## Risks

- **Decay feels punitive.** Mitigation: grace window 7–15 days, floor at 55%, copy explains the curve.
- **Too many surfaces for v1.** Mitigation: shared primitives and machines; Book hub uses sheets instead of extra routes.
- **Local-only document size.** Fine at 300 moves (tens of KB). SQLite is the documented scale path behind `KeyValueStore`.
- **Auth stand-in mistaken for production.** The UI and README state it explicitly.
