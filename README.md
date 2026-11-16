# MovesBook

A breaking-training book. Not a coach: a mirror. Every move you learn, create and master — in one place, with honest decay, honest levels, and no streaks.

This repository is a 1:1 product rebuild of [movesbook.app](https://movesbook.app/en) as a **cross-platform Expo + TypeScript monorepo**, with a monochrome token-driven design system and every implicit UI state machine made explicit in XState v5. The surfaces are additionally being rebuilt screen-by-screen in the **Fluent 2 language** on the Klein Graphite palette, keeping the reference information architecture exactly — see `docs/remix/README.md` and the side-by-side treatments in `docs/remix/before-after.md`.

---

## Why this shape

Three constraints drive every decision:

1. **A design primitive, not a theme.** All visual decisions come from scales (4pt spacing, 10 stages, zinc neutrals with one International Klein Blue). The palette is monochrome by default, by decision (ADR-001 in `docs/remix/decisions.md`): there is no accent picker and there never will be one — the blue is the brand, and the brand is not a preference.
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

`dev:app` claims both ports before starting. A stale MovesBook listener is stopped and replaced; a process from another project is reported and left alone. One lock (`.movesbook-dev.lock`, removed on exit) makes the orchestrator the single owner: a second `dev:app` takes over the old stack instead of racing it. "Ready" is earned: the API must answer `/health`, and the web server must serve its shell *and* the Metro bundle that shell references, so the browser tab renders on first open instead of spinning while Metro compiles. Ctrl-C — or either server exiting — stops both and sweeps any leftover listener, so neither port is left orphaned. Use `dev:stop` when a previous session was killed abruptly.

## What is implemented (2026-11-12)

The Fluent 2 rebuild (branch `feat/fluent-klein-rebuild`, the active workstream) covers, screen by screen and IA-fidelitous to `screenshots/`:

- **Welcome** (accountless entry) and **Onboarding** (optional birth month/year — 12 month chips + validated year, privacy explainer, everything skippable).
- **Home** — month title → month sheet, week strip, log-today card, selected-day block, shape-coded logged kinds (training/battle/conditioning/rest/notes).
- **Moves** — vocabulary with mastery distribution, search/filter/sort; Sets; Drill and Tabata; Links (lineage, threshold-derived); Create (the reference's five cards — Combine is live and derived from the actual library, Restore/Remix/Rebuild opens the composer, the rest say "Not built yet" instead of faking it).
- **Move detail** and **composer** — levels, decay, stages, journal, lineage, unsaved-changes guards, single-flight save.
- **Battle** — round-by-round plan with derived arc feedback, share, prep countdown, freestyle + Trust Mode, spar ("Start spar" in Breakers).
- **Log today** — Training / Battle / Conditioning / Rest (required fields machine-enforced: session name, rest type).
- **Book** — My Book / Stance / Sessions tabs; reports retained as a detail; sessions list with expand.
- **Search** — the reference's five filters, all backed by real collections (habits are indexed now).
- **Settings** — Appearance, Behaviour, honest-disabled Notifications, Data & Privacy, Sync + About.
- API unchanged (`GET /agent/machines`, `POST /agent/move/validate`, `POST /sync/push`, `GET /sync/pull`, `POST /insights/weekly`).

## Verification (2026-11-12)

```text
bun run typecheck       → clean
bun run test            → 104/104 across domain, machines, repository, API and contract tests
bun run check:contrast  → 25 foreground/surface pairs × 2 modes — all pass
bun run export:web      → production web bundle OK
openspec validate       → fluent-klein-rebuild valid
```

Measured on this checkout: 500-move vocabulary renders ~353 DOM nodes with first paint ≈ 472ms (1× CPU) / 544ms (4× throttle) at 375×812pt (see `docs/remix/performance.md`). Contrast, colour-blind simulation and narrow-width evidence live in `docs/remix/a11y/`. 1440pt captures are under `docs/remix/shots/after/`.

Not verified: native iOS/Android builds and physical devices; payments and a real auth provider (both by design); native notifications (by design); 200% text scaling (the web export ships RN Web px units — nothing to measure); device-level scroll FPS and long-task traces.

For the rebuild's own ledger, see `openspec/changes/fluent-klein-rebuild/tasks.md`; for screen-by-screen before/after, `docs/remix/before-after.md`; for the parity contract, `docs/remix/parity.md`.

## Deliberate non-goals (v1)

- Payments. No billing SDK or paywall surface ships in this build.
- Real auth provider. The profile is local; there is no sign-in flow.
- Camera / replay capture. Not included.
- Server persistence beyond a memory journal. The `SyncJournal` port is the seam; a D1/Postgres adapter is a three-method implementation.

## Credits

Product concept and copy direction: [MovesBook](https://movesbook.app/en) (Beppe / bboy Thai-Rock). Standards by O.U.R. / BLOC, used with permission for personal self-assessment. This rebuild is an engineering exercise, not an official client.
