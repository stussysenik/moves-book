# ADR 0003 — XState v5 for every interaction with more than two modes

**Status:** accepted

## Context

The app has flows where booleans lie: saving vs saved, paused vs running vs finished, trust mode vs revealed, offline vs pending vs syncing. Boolean soup produces double writes, stale spinners and unreachable states.

## Decision

- Model each such surface as an explicit XState v5 machine in `packages/core/src/machines/`.
- **No side effects inside machines.** Clocks send `TICK`; adapters send `SAVED`/`FAILED`/`LOGGED`. Storage and network are injected at the call site.
- Each machine exports a `MachineSpec` with purpose, states, events, invariants and surface. Specs are aggregated in `MACHINE_CATALOG` and served to agents.
- Tests assert forbidden transitions (double save, empty finish, offline flush, focus wrap) — not just happy paths.
- Screens read `snapshot.matches(...)` for rendering only; they never invent their own loading flags.

## Consequences

- Deterministic tests without timers or mocks.
- A designer can read the spec, an agent can query it, an engineer can debug a state name.
- Extra ceremony for simple toggles; we deliberately do **not** machine-ise pure selection (e.g. tab choice) where there is no transition constraint.
- `snapshot.can(event)` gates buttons so the UI and the machine cannot disagree.

## Alternatives considered

- **Zustand/Redux with flags.** Lighter, but reproduces the bug class we are removing.
- **React state per screen.** Fine for tabs; unsafe for save lifecycles and timers.
- **XState with services inside machines.** Convenient, but couples domain to platform and makes tests slow.
