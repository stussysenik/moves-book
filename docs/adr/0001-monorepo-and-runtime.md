# ADR 0001 — Monorepo with inward dependencies

**Status:** accepted

## Context

The rebuild must work on iOS, Android and web, keep domain logic testable without a device, and let a reviewer see the seams that would let a team of ten work in it.

## Decision

Bun workspaces with four packages and two apps:

```
apps/mobile  →  packages/design, packages/data, packages/contracts  →  packages/core
apps/api     →  packages/contracts                                  →  packages/core
```

- `core` has no React/React Native/storage/fetch imports. It is pure TypeScript and XState.
- `design` has no domain imports. It takes props, not models.
- `data` owns schema, migrations and repositories; it depends on `core` types and Zod for boundary parsing.
- `contracts` is the only shared wire format.
- Platform adapters (AsyncStorage, Share, Haptics) live in `apps/mobile/src/lib` or the design primitives.

## Consequences

- Machines and decay are tested in Node in ~250ms.
- Screens compose; they cannot own business rules by accident.
- A dependency in the wrong direction is a review rejection, not a style preference.
- Web and native share everything except the storage adapter and a handful of `Platform.OS` guards.

## Alternatives considered

- **Single Expo app.** Fastest to start, but pushes domain logic into components and makes tests need a JSX runtime.
- **Next.js + React Native Web.** Excellent for web, but the brief is cross-platform-first; Expo Router gives one route tree for three targets.
- **Turborepo/Nx.** Not warranted at this size; Bun workspaces cover linking and scripts without config.
