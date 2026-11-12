# MovesBook

A breaking-training book. Not a coach: a mirror. Every move you learn, create and master — in one place, with honest decay, honest levels, and no streaks.

This repository is a 1:1 product rebuild of [movesbook.app](https://movesbook.app/en) as a **cross-platform Expo + TypeScript monorepo**, with a monochrome, token-driven design system and every implicit UI state machine made explicit in XState v5.

---

## Why this shape

Three constraints drive every decision:

1. **A design primitive, not a theme.** All visual decisions come from scales (4pt spacing, 10 stages, 12-step greyscale). The product ships monochrome; swapping one accent token (`mono` → `ember` → `cobalt` → `moss`) restyles every surface without touching a component.
2. **Impossible states should be unrepresentable.** "Saving twice", "a Tabata pause restarting the countdown", "logging a session tomorrow", "focus wrapping past the last search result" are all modelled as explicit machines. See [`docs/state-machines.md`](docs/state-machines.md).
3. **Local-first.** The book is a local document with a typed outbox. Writes never wait on the network; sync is a separate, inspectable concern.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Runtime | **Bun workspaces** | One lockfile, one `bun install`, fast workspace linking. |
| App | **Expo SDK 58 / React Native 0.88 / Expo Router** | iOS, Android and web from one route tree. |
| Language | **TypeScript strict** (`noUncheckedIndexedAccess`, no implicit any) | The boundary is machine-checked, not documented. |
| State | **XState v5** | 11 machines, each with a reachable surface, invariants and tests. |
| Motion | **Reanimated 4** (`withTiming`, entering/exiting, no layout thrash) | Deterministic, reduced-motion aware. |
| Design | **Own token system + primitives** (`packages/design`) | No component library between the product and the pixels. |
| Data | **Repository + immutable snapshots** (`packages/data`) | Sync reads are synchronous; persistence is debounced. |
| API | **Hono + Zod contracts** (`apps/api`) | Shared schemas, agent-readable catalog, idempotent sync. |

## Repository layout

```
apps/
  mobile/            Expo Router app (iOS / Android / web)
    app/             Routes — the only place that knows navigation
    src/             Providers, platform adapters, chrome
  api/               Hono API: sync journal, agent catalog, insights
packages/
  core/              Domain + state machines. Zero React, zero I/O.
  design/            Tokens, theme, primitives, icons, motion
  data/              Book schema, migrations, repositories, sync client, demo book
  contracts/         Zod wire schemas shared by app and API
docs/
  adr/               Architecture decisions
  product/PRD.md     Scope, non-goals, acceptance criteria
  state-machines.md  Every machine, its invariants and its tests
screenshots/         Reference capture of the shipped app (input for the rebuild)
```

Dependency direction is strictly inward: `app → data/design → core`, `api → contracts → core`. Core never imports React, React Native, storage or `fetch`.

## Commands

```bash
bun install                 # install everything
bun run dev                 # Expo web dev server (:8099)
bun run dev:mobile          # Expo Go / dev client
bun run api                 # Hono API (:8787)
bun run dev:app             # API (:8787) + Expo web (:8099), owned together
bun run dev:stop            # stop only MovesBook's servers on those ports
bun run typecheck           # tsc --noEmit over the whole monorepo
bun run test                # Vitest: domain, machines, API contracts
bun run export:web          # production web bundle
```

`dev:app` claims both ports before starting. A stale MovesBook listener is stopped and replaced; a process from another project is reported and left alone. One lock (`.movesbook-dev.lock`, removed on exit) makes the orchestrator the single owner: a second `dev:app` takes over the old stack instead of racing it. Ctrl-C — or either server exiting — stops both and sweeps any leftover listener, so neither port is left orphaned. Use `dev:stop` when a previous session was killed abruptly.

## What is implemented

- Onboarding (optional birth date → name → empty book), local-first by default.
- Home: month + week strip, day view, log-today, active-injury banner, week summary, written monthly narrative, GAP (stale moves), habits, pinned notes.
- Moves: vocabulary with mastery distribution, search/filter/sort, move composer, move detail with 10-stage execution dial, decay, journal, rep logging, lineage, archive/restore.
- Sets, drill (rep counter), Tabata (interval protocol, body check), spar (solo/1v1).
- Battle: round-by-round plan with derived arc feedback, battle prep countdown, freestyle with Trust Mode, breakers (rivals / sparring / crew).
- Book: sessions, milestones, notes, habits, goals, injuries, history, GAP, My Stance (5-axis radar + previous self), reports.
- Global search (TextStream) with clamped keyboard focus.
- Settings: theme mode, accent slot, reduced motion, haptics, export, sample data, reset, sync.
- API: `GET /agent/machines`, `POST /agent/move/validate`, `POST /sync/push`, `GET /sync/pull`, `POST /insights/weekly`.

## Verification

```text
bun run typecheck   → clean (app, api, all four packages)
bun run test        → 75 passing across domain, machine, repository and API tests
bun run export:web  → 19 web bundles exported
```

Verified in a desktop browser against the production web export: the primary surfaces at
320, 375 and 1440pt in both themes, with no page errors and no horizontal overflow. The
500-move library mount produces no long task over 50ms at normal speed; under a 4× CPU
throttle the initial mount is 53–55ms and scripted scrolling stays under 27ms per frame.

Not verified: native iOS/Android builds, payments and a real auth provider. The app uses only
Expo-supported APIs (Reanimated, SVG, AsyncStorage, haptics), so it should remain
dev-client/Expo Go compatible, but no native build was produced here.

## Deliberate non-goals (v1)

- Payments. No billing SDK or paywall surface ships in this build.
- Real auth provider. The profile is local; there is no sign-in flow.
- Camera / replay capture. Not included.
- Server persistence beyond a memory journal. The `SyncJournal` port is the seam; a D1/Postgres adapter is a three-method implementation.

## Credits

Product concept and copy direction: [MovesBook](https://movesbook.app/en) (Beppe / bboy Thai-Rock). Standards by O.U.R. / BLOC, used with permission for personal self-assessment. This rebuild is an engineering exercise, not an official client.
