# Repository Guidelines
> Governance: project deltas from the global bases (`~/Desktop/opencode-setup/AGENTS.md` for OpenCode, `~/Desktop/claude-md/CLAUDE.md` for Claude Code); this file wins on conflict. This file is a design decision — propose, quote the diff, wait for yes, then edit.


## Product and authority

MovesBook is a personal training book, not a coach. It never generates moves, never cheers, never shames with streaks. Any change that makes the product more "engaging" at the cost of honesty is out of scope.

Distinguish **observation** (what the data says), **derivation** (what a pure function computes), and **unknown** (what we do not have). The decay engine and the written reports are derivations — never invent a number the book does not contain.

## Architecture and ownership

- Dependencies flow inward: `apps/* → packages/{design,data,contracts} → packages/core`.
- `packages/core` owns domain semantics, machines and read models. It must not import React, React Native, storage, `fetch` or Expo APIs.
- `packages/design` owns every visual decision. Screens may not use raw colors, pixel spacing or ad-hoc font sizes.
- `packages/data` owns persistence and migrations; it knows a `KeyValueStore` port, never AsyncStorage directly. Platform adapters live in `apps/mobile/src/lib/`.
- `packages/contracts` owns the wire format. If a field changes, both sides change or neither does.
- Routes in `apps/mobile/app/` compose; they do not contain domain logic that belongs in `core`.

## State machines are contracts

Every interactive surface with more than two meaningful modes gets a machine in `packages/core/src/machines/`, a `MachineSpec` (purpose, states, events, invariants, surface) and tests for its invariants.

When adding a machine:

1. Write the spec first (`spec({...})`) — it is served to agents by `GET /agent/machines`.
2. Make side effects adapters: machines consume `TICK`, `SAVED`, `FAILED`; they never call storage or `fetch`.
3. Add it to `MACHINE_CATALOG`.
4. Test the forbidden transitions, not just the happy path. "Double tap does nothing" is the test that matters.

Do not add a boolean (`isLoading`, `isSaving`, `isOpen`) when a state name already exists. Derived booleans (`snapshot.matches("saving")`) are for rendering only.

## Design system rules

- Spacing comes from `SPACE` tokens (`p="4"` = 16pt). New steps require an ADR.
- Colors come from semantic theme keys (`text`, `textMuted`, `surface`, `accent`, …). Never a hex in a screen.
- Typography comes from type roles (`display`, `title`, `heading`, `body`, `label`, `micro`).
- Motion goes through primitives or `MOTION` durations and must honour `reduceMotion`.
- The palette is monochrome by default. Accents are a slot, not a theme rewrite.
- Icons are named semantically in `packages/design/src/icons.tsx`; raw glyphs are an escape hatch, not the default.

## Data and migrations

- Persisted shape is versioned (`SCHEMA_VERSION`) and parsed at the boundary (`parseBookEnvelope`). A damaged document is preserved under a recovery key and replaced with a usable book.
- New fields need: type in `core/domain/types.ts`, default in `data/schema.ts`, migration step, and a test.
- Mutations go through `BookStore`. No screen writes to storage.

## Testing

- `bun run test` runs domain, machine and API contract tests (Vitest, node environment).
- Domain tests cover decay, stages, round arcs and calendar math.
- Machine tests cover guards, single-flight saves and forbidden transitions.
- API tests cover idempotency and contract validation.
- Report unverified coverage explicitly. Do not claim native builds, payments or real auth were exercised.

## Development

```bash
bun install
bun run typecheck   # required before a PR
bun run test        # required before a PR
bun run export:web  # required when routes or native deps change
```

Start the full stack with `bun run dev:app` and stop it with `bun run dev:stop`. The orchestrator owns `:8787` and `:8099` through `.movesbook-dev.lock`: it reclaims stale MovesBook listeners, refuses to kill a foreign process, and releases both ports when either server exits or the session is interrupted. Do not add blind `lsof | xargs kill` shortcuts.

Never commit `node_modules/`, `.expo/`, `dist/`, secrets or local `.env` files.

## Commits

Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`). Describe behaviour change and the verification that actually ran. Mark breaking changes with `!`.

## Human ownership

AI-assisted changes are welcome. A human must review the diff, run the listed checks, and own the result. Do not mark a change verified because a generator said so.
